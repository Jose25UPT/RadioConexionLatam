use std::collections::HashMap;

use axum::body::Bytes;
use axum::extract::State;
use axum::http::{header, HeaderMap, StatusCode};
use axum::routing::{get, patch, post};
use axum::{Json, Router};
use serde::Deserialize;
use serde_json::{json, Value};

use crate::auth::{
    create_token, find_user_by_id, find_user_by_login, hash_password, require_roles, require_user,
    update_user_profile, verify_password,
};
use crate::error::{ApiResult, AppError};
use crate::models::{UserProfileUpdate, UserRow, USER_SELECT};
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/api/auth/register", post(register))
        .route("/api/auth/login", post(login))
        .route("/api/auth/me", get(me))
        .route("/api/auth/usuarios", get(listar_usuarios))
        .route("/api/auth/me/profile", patch(actualizar_mi_perfil))
}

#[derive(Debug, Deserialize)]
struct RegisterPayload {
    nombre_usuario: String,
    email: String,
    password: String,
    #[serde(default = "default_role")]
    rol: String,
    nombre_completo: Option<String>,
    avatar: Option<String>,
    titulo: Option<String>,
    bio: Option<String>,
    frase: Option<String>,
}

fn default_role() -> String {
    "autor".to_string()
}

async fn register(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<RegisterPayload>,
) -> ApiResult<(StatusCode, Json<Value>)> {
    let admin = require_user(&state, &headers).await?;
    require_roles(&admin, &["admin"])?;

    let username = payload.nombre_usuario.trim().to_string();
    let email = payload.email.trim().to_string();
    if username.is_empty() || email.is_empty() || payload.password.is_empty() {
        return Err(AppError::bad_request(
            "Usuario, email y contraseña son requeridos",
        ));
    }
    if !email.contains('@') {
        return Err(AppError::bad_request("Email inválido"));
    }

    let exists: Option<i32> = sqlx::query_scalar(
        "SELECT id FROM usuarios WHERE email = $1 OR nombre_usuario = $2 LIMIT 1",
    )
    .bind(&email)
    .bind(&username)
    .fetch_optional(&state.pg)
    .await?;
    if exists.is_some() {
        return Err(AppError::bad_request("Email o nombre de usuario ya existe"));
    }

    let rol_nombre = payload.rol.trim().to_lowercase();
    let rol_id: Option<i32> =
        sqlx::query_scalar("SELECT id FROM roles WHERE LOWER(nombre) = LOWER($1) LIMIT 1")
            .bind(&rol_nombre)
            .fetch_optional(&state.pg)
            .await?;
    let Some(rol_id) = rol_id else {
        return Err(AppError::bad_request(format!(
            "Rol '{}' no existe",
            payload.rol
        )));
    };

    let password_hash = hash_password(&payload.password)?;
    let new_id: i32 = sqlx::query_scalar(
        r#"INSERT INTO usuarios
           (nombre_usuario, email, password_hash, rol_id, nombre_completo, avatar, titulo, biografia, frase_personal, activo, verificado)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE, FALSE)
           RETURNING id"#,
    )
    .bind(&username)
    .bind(&email)
    .bind(password_hash)
    .bind(rol_id)
    .bind(payload.nombre_completo)
    .bind(payload.avatar)
    .bind(payload.titulo)
    .bind(payload.bio)
    .bind(payload.frase)
    .fetch_one(&state.pg)
    .await?;

    let user = find_user_by_id(&state.pg, new_id)
        .await?
        .ok_or_else(|| AppError::internal("Usuario creado pero no encontrado"))?;
    Ok((StatusCode::CREATED, Json(user.public_json())))
}

async fn login(
    State(state): State<AppState>,
    headers: HeaderMap,
    body: Bytes,
) -> ApiResult<Json<Value>> {
    let content_type = headers
        .get(header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");
    let (username, password) = parse_login_body(content_type, &body)?;

    let user = find_user_by_login(&state.pg, &username)
        .await?
        .ok_or_else(|| AppError::unauthorized("Credenciales inválidas"))?;

    if !verify_password(&password, &user.password_hash) {
        return Err(AppError::unauthorized("Credenciales inválidas"));
    }
    if !user.activo {
        return Err(AppError::forbidden(
            "Usuario inactivo. Contacta al administrador.",
        ));
    }

    let role = user
        .rol_nombre
        .clone()
        .unwrap_or_else(|| "usuario".to_string());
    let token = create_token(&user.nombre_usuario, &role, &state.config.jwt_secret)?;
    Ok(Json(json!({
        "access_token": token,
        "token_type": "bearer",
    })))
}

fn parse_login_body(content_type: &str, body: &[u8]) -> ApiResult<(String, String)> {
    let ct = content_type.to_ascii_lowercase();

    if ct.starts_with("application/json") {
        let value: Value = serde_json::from_slice(body)
            .map_err(|_| AppError::bad_request("Cuerpo JSON inválido"))?;
        let username = value
            .get("username")
            .or_else(|| value.get("nombre_usuario"))
            .or_else(|| value.get("email"))
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();
        let password = value
            .get("password")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();
        return Ok((username, password));
    }

    if ct.starts_with("multipart/form-data") {
        let mut fields = parse_multipart_fields(content_type, body);
        let username = fields.remove("username").unwrap_or_default();
        let password = fields.remove("password").unwrap_or_default();
        return Ok((username, password));
    }

    let map: HashMap<String, String> = serde_urlencoded::from_bytes(body).unwrap_or_default();
    let username = map
        .get("username")
        .or_else(|| map.get("nombre_usuario"))
        .cloned()
        .unwrap_or_default();
    let password = map.get("password").cloned().unwrap_or_default();
    Ok((username, password))
}

fn parse_multipart_fields(content_type: &str, body: &[u8]) -> HashMap<String, String> {
    let mut fields = HashMap::new();
    let boundary = content_type
        .split(';')
        .filter_map(|part| part.trim().strip_prefix("boundary="))
        .map(|b| b.trim_matches('"').to_string())
        .next();
    let Some(boundary) = boundary else {
        return fields;
    };

    let body_str = String::from_utf8_lossy(body);
    for chunk in body_str.split(&format!("--{boundary}")) {
        let chunk = chunk.trim_start_matches("\r\n");
        if chunk.is_empty() || chunk.starts_with("--") {
            continue;
        }
        let Some((raw_headers, raw_value)) = chunk.split_once("\r\n\r\n") else {
            continue;
        };
        let Some(name) = extract_multipart_name(raw_headers) else {
            continue;
        };
        let value = raw_value.trim_end_matches("\r\n").to_string();
        fields.insert(name, value);
    }
    fields
}

fn extract_multipart_name(headers: &str) -> Option<String> {
    for line in headers.lines() {
        let lower = line.to_ascii_lowercase();
        if lower.starts_with("content-disposition:") {
            if let Some(start) = line.find("name=\"") {
                let rest = &line[start + 6..];
                if let Some(end) = rest.find('"') {
                    return Some(rest[..end].to_string());
                }
            }
        }
    }
    None
}

async fn me(State(state): State<AppState>, headers: HeaderMap) -> ApiResult<Json<Value>> {
    let user = require_user(&state, &headers).await?;
    Ok(Json(user.public_json()))
}

async fn listar_usuarios(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> ApiResult<Json<Vec<Value>>> {
    let admin = require_user(&state, &headers).await?;
    require_roles(&admin, &["admin"])?;
    let sql = format!("{USER_SELECT} ORDER BY u.id ASC");
    let users = sqlx::query_as::<_, UserRow>(&sql)
        .fetch_all(&state.pg)
        .await?;
    Ok(Json(users.iter().map(UserRow::public_json).collect()))
}

async fn actualizar_mi_perfil(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<UserProfileUpdate>,
) -> ApiResult<Json<Value>> {
    let user = require_user(&state, &headers).await?;
    update_user_profile(&state.pg, user.id, &payload).await?;
    Ok(Json(json!({ "ok": true })))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parsea_login_urlencoded() {
        let (u, p) = parse_login_body(
            "application/x-www-form-urlencoded",
            b"username=admin&password=secreto",
        )
        .unwrap();
        assert_eq!(u, "admin");
        assert_eq!(p, "secreto");
    }

    #[test]
    fn parsea_login_multipart() {
        let boundary = "----WebKitFormBoundaryTest";
        let body = format!(
            "--{boundary}\r\nContent-Disposition: form-data; name=\"username\"\r\n\r\nadmin\r\n--{boundary}\r\nContent-Disposition: form-data; name=\"password\"\r\n\r\nsecreto\r\n--{boundary}--\r\n"
        );
        let content_type = format!("multipart/form-data; boundary={boundary}");
        let (u, p) = parse_login_body(&content_type, body.as_bytes()).unwrap();
        assert_eq!(u, "admin");
        assert_eq!(p, "secreto");
    }
}
