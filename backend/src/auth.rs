use axum::http::{header, HeaderMap};
use chrono::Utc;
use jsonwebtoken::{decode, encode, Algorithm, DecodingKey, EncodingKey, Header, Validation};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sqlx::{PgPool, Postgres, QueryBuilder};

use crate::error::{ApiResult, AppError};
use crate::models::{UserProfileUpdate, UserRow, USER_SELECT};
use crate::state::AppState;

const TOKEN_TTL_SECONDS: i64 = 480 * 60;

#[derive(Debug, Serialize, Deserialize)]
pub struct Claims {
    pub sub: String,
    pub rol: String,
    pub exp: usize,
}

pub fn truncate_password(password: &str) -> String {
    if password.len() <= 72 {
        return password.to_string();
    }
    let mut end = 72;
    while end > 0 && !password.is_char_boundary(end) {
        end -= 1;
    }
    password[..end].to_string()
}

pub fn hash_password(password: &str) -> ApiResult<String> {
    let pwd = truncate_password(password);
    bcrypt::hash(pwd, bcrypt::DEFAULT_COST)
        .map_err(|e| AppError::internal(format!("Error generando contraseña: {e}")))
}

pub fn verify_password(password: &str, hash: &str) -> bool {
    let pwd = truncate_password(password);
    bcrypt::verify(pwd, hash).unwrap_or(false)
}

pub fn create_token(username: &str, role: &str, secret: &str) -> ApiResult<String> {
    let claims = Claims {
        sub: username.to_string(),
        rol: role.to_string(),
        exp: (Utc::now().timestamp() + TOKEN_TTL_SECONDS) as usize,
    };
    encode(
        &Header::new(Algorithm::HS256),
        &claims,
        &EncodingKey::from_secret(secret.as_bytes()),
    )
    .map_err(|e| AppError::internal(format!("Error creando token: {e}")))
}

pub fn decode_token(token: &str, secret: &str) -> Option<Claims> {
    decode::<Claims>(
        token,
        &DecodingKey::from_secret(secret.as_bytes()),
        &Validation::new(Algorithm::HS256),
    )
    .ok()
    .map(|data| data.claims)
}

pub async fn find_user_by_login(pg: &PgPool, login: &str) -> ApiResult<Option<UserRow>> {
    let value = login.trim();
    if value.is_empty() {
        return Ok(None);
    }
    let sql = format!(
        "{USER_SELECT} WHERE LOWER(u.nombre_usuario) = LOWER($1) OR LOWER(u.email) = LOWER($1) LIMIT 1"
    );
    let user = sqlx::query_as::<_, UserRow>(&sql)
        .bind(value)
        .fetch_optional(pg)
        .await?;
    Ok(user)
}

pub async fn find_user_by_id(pg: &PgPool, id: i32) -> ApiResult<Option<UserRow>> {
    let sql = format!("{USER_SELECT} WHERE u.id = $1 LIMIT 1");
    let user = sqlx::query_as::<_, UserRow>(&sql)
        .bind(id)
        .fetch_optional(pg)
        .await?;
    Ok(user)
}

pub async fn require_user(state: &AppState, headers: &HeaderMap) -> ApiResult<UserRow> {
    let raw = headers
        .get(header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        .ok_or_else(|| AppError::unauthorized("No autenticado"))?;

    let token = raw
        .strip_prefix("Bearer ")
        .or_else(|| raw.strip_prefix("bearer "))
        .unwrap_or(raw)
        .trim();

    if token.is_empty() {
        return Err(AppError::unauthorized("Token inválido o expirado"));
    }

    let claims = decode_token(token, &state.config.jwt_secret)
        .ok_or_else(|| AppError::unauthorized("Token inválido o expirado"))?;

    let user = find_user_by_login(&state.pg, &claims.sub)
        .await?
        .ok_or_else(|| AppError::unauthorized("Usuario inactivo o no encontrado"))?;

    if !user.activo {
        return Err(AppError::unauthorized("Usuario inactivo o no encontrado"));
    }
    Ok(user)
}

pub fn require_roles(user: &UserRow, roles: &[&str]) -> ApiResult<()> {
    let Some(role) = user.rol_nombre.as_deref() else {
        return Err(AppError::forbidden("Usuario sin rol asignado"));
    };
    if roles.iter().any(|r| *r == role) {
        Ok(())
    } else {
        Err(AppError::forbidden("Permisos insuficientes"))
    }
}

pub fn has_role(user: &UserRow, role: &str) -> bool {
    user.rol_nombre.as_deref() == Some(role)
}

pub async fn update_user_profile(
    pg: &PgPool,
    user_id: i32,
    payload: &UserProfileUpdate,
) -> ApiResult<()> {
    payload.validate().map_err(AppError::bad_request)?;

    let mut qb: QueryBuilder<Postgres> =
        QueryBuilder::new("UPDATE usuarios SET updated_at = NOW()");
    let mut has_changes = false;

    if let Some(v) = &payload.nombre_completo {
        qb.push(", nombre_completo = ").push_bind(v.clone());
        has_changes = true;
    }
    if let Some(v) = &payload.avatar {
        qb.push(", avatar = ").push_bind(v.clone());
        has_changes = true;
    }
    if let Some(v) = &payload.titulo {
        qb.push(", titulo = ").push_bind(v.clone());
        has_changes = true;
    }
    if let Some(v) = &payload.bio {
        qb.push(", biografia = ").push_bind(v.clone());
        has_changes = true;
    }
    if let Some(v) = &payload.frase {
        qb.push(", frase_personal = ").push_bind(v.clone());
        has_changes = true;
    }
    if let Some(v) = &payload.redes_sociales {
        let redes: Value = serde_json::to_value(v).unwrap_or_else(|_| json!({}));
        qb.push(", redes_sociales = ").push_bind(redes);
        has_changes = true;
    }
    if let Some(v) = &payload.especialidades {
        qb.push(", especialidades = ").push_bind(v.clone());
        has_changes = true;
    }
    if let Some(v) = &payload.logros {
        qb.push(", logros = ").push_bind(v.clone());
        has_changes = true;
    }
    if let Some(v) = &payload.anime_favoritos {
        qb.push(", anime_favoritos = ").push_bind(v.clone());
        has_changes = true;
    }

    if has_changes {
        qb.push(" WHERE id = ").push_bind(user_id);
        qb.build().execute(pg).await?;
    }
    Ok(())
}
