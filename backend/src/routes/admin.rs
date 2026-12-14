use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode};
use axum::routing::{delete, get, patch, put};
use axum::{Json, Router};
use rand::distributions::Alphanumeric;
use rand::Rng;
use serde_json::{json, Value};
use sqlx::Row;

use crate::auth::{
    find_user_by_id, hash_password, require_roles, require_user, update_user_profile,
};
use crate::error::{ApiResult, AppError};
use crate::models::{UserProfileUpdate, UserRow, USER_SELECT};
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/api/admin/roles", get(listar_roles).post(crear_rol))
        .route(
            "/api/admin/roles/{rol_id}",
            put(actualizar_rol).delete(eliminar_rol),
        )
        .route("/api/admin/users", get(listar_usuarios).post(crear_usuario))
        .route("/api/admin/users/{user_id}", delete(eliminar_usuario))
        .route("/api/admin/users/{user_id}/role", put(cambiar_rol_usuario))
        .route(
            "/api/admin/users/{user_id}/nombre",
            patch(actualizar_nombre_usuario),
        )
        .route(
            "/api/admin/users/{user_id}/activo",
            patch(set_activo_usuario),
        )
        .route("/api/admin/users/{user_id}/toggle", patch(toggle_usuario))
        .route(
            "/api/admin/users/{user_id}/reset_password",
            patch(resetear_password_usuario),
        )
        .route(
            "/api/admin/users/{user_id}/profile",
            patch(actualizar_perfil_usuario),
        )
        .route("/api/admin/metricas", get(obtener_metricas))
}

fn str_field<'a>(payload: &'a Value, keys: &[&str]) -> Option<&'a str> {
    keys.iter()
        .find_map(|key| payload.get(*key).and_then(|v| v.as_str()))
}

async fn listar_roles(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> ApiResult<Json<Vec<Value>>> {
    let admin = require_user(&state, &headers).await?;
    require_roles(&admin, &["admin"])?;

    let rows = sqlx::query(
        "SELECT id, nombre, descripcion, COALESCE(activo, true) AS activo, permisos FROM roles ORDER BY id ASC",
    )
    .fetch_all(&state.pg)
    .await?;

    let roles = rows
        .iter()
        .map(|row| {
            json!({
                "id": row.get::<i32, _>("id"),
                "nombre": row.get::<String, _>("nombre"),
                "descripcion": row.get::<Option<String>, _>("descripcion"),
                "activo": row.get::<bool, _>("activo"),
                "permisos": row.get::<Option<Value>, _>("permisos").unwrap_or_else(|| json!({})),
            })
        })
        .collect();
    Ok(Json(roles))
}

async fn crear_rol(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<Value>,
) -> ApiResult<(StatusCode, Json<Value>)> {
    let admin = require_user(&state, &headers).await?;
    require_roles(&admin, &["admin"])?;

    let nombre = str_field(&payload, &["nombre"])
        .unwrap_or("")
        .trim()
        .to_lowercase();
    if nombre.is_empty() {
        return Err(AppError::bad_request("Nombre de rol requerido"));
    }
    let exists: Option<i32> = sqlx::query_scalar("SELECT id FROM roles WHERE nombre = $1 LIMIT 1")
        .bind(&nombre)
        .fetch_optional(&state.pg)
        .await?;
    if exists.is_some() {
        return Err(AppError::bad_request("El rol ya existe"));
    }
    let descripcion = payload.get("descripcion").and_then(|v| v.as_str());
    let permisos = payload
        .get("permisos")
        .filter(|v| v.is_object())
        .cloned()
        .unwrap_or_else(|| json!({}));
    let id: i32 = sqlx::query_scalar(
        "INSERT INTO roles (nombre, descripcion, permisos, activo) VALUES ($1, $2, $3, TRUE) RETURNING id",
    )
    .bind(&nombre)
    .bind(descripcion)
    .bind(permisos)
    .fetch_one(&state.pg)
    .await?;

    Ok((
        StatusCode::CREATED,
        Json(json!({ "id": id, "nombre": nombre })),
    ))
}

async fn actualizar_rol(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(rol_id): Path<i32>,
    Json(payload): Json<Value>,
) -> ApiResult<Json<Value>> {
    let admin = require_user(&state, &headers).await?;
    require_roles(&admin, &["admin"])?;

    let exists: Option<i32> = sqlx::query_scalar("SELECT id FROM roles WHERE id = $1")
        .bind(rol_id)
        .fetch_optional(&state.pg)
        .await?;
    if exists.is_none() {
        return Err(AppError::not_found("Rol no encontrado"));
    }

    if let Some(nombre) = payload.get("nombre").and_then(|v| v.as_str()) {
        let nombre = nombre.trim().to_lowercase();
        if !nombre.is_empty() {
            sqlx::query("UPDATE roles SET nombre = $1, updated_at = NOW() WHERE id = $2")
                .bind(nombre)
                .bind(rol_id)
                .execute(&state.pg)
                .await?;
        }
    }
    if let Some(desc) = payload.get("descripcion") {
        sqlx::query("UPDATE roles SET descripcion = $1, updated_at = NOW() WHERE id = $2")
            .bind(desc.as_str())
            .bind(rol_id)
            .execute(&state.pg)
            .await?;
    }
    if let Some(permisos) = payload.get("permisos").filter(|v| v.is_object()) {
        sqlx::query("UPDATE roles SET permisos = $1, updated_at = NOW() WHERE id = $2")
            .bind(permisos.clone())
            .bind(rol_id)
            .execute(&state.pg)
            .await?;
    }
    if let Some(activo) = payload.get("activo") {
        sqlx::query("UPDATE roles SET activo = $1, updated_at = NOW() WHERE id = $2")
            .bind(activo.as_bool().unwrap_or(false))
            .bind(rol_id)
            .execute(&state.pg)
            .await?;
    }
    Ok(Json(json!({ "ok": true })))
}

async fn eliminar_rol(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(rol_id): Path<i32>,
) -> ApiResult<StatusCode> {
    let admin = require_user(&state, &headers).await?;
    require_roles(&admin, &["admin"])?;

    let exists: Option<i32> = sqlx::query_scalar("SELECT id FROM roles WHERE id = $1")
        .bind(rol_id)
        .fetch_optional(&state.pg)
        .await?;
    if exists.is_none() {
        return Err(AppError::not_found("Rol no encontrado"));
    }
    let users: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM usuarios WHERE rol_id = $1")
        .bind(rol_id)
        .fetch_one(&state.pg)
        .await?;
    if users > 0 {
        return Err(AppError::bad_request("No se puede eliminar un rol en uso"));
    }
    sqlx::query("DELETE FROM roles WHERE id = $1")
        .bind(rol_id)
        .execute(&state.pg)
        .await?;
    Ok(StatusCode::NO_CONTENT)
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
    Ok(Json(users.iter().map(UserRow::admin_json).collect()))
}

async fn crear_usuario(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<Value>,
) -> ApiResult<(StatusCode, Json<Value>)> {
    let admin = require_user(&state, &headers).await?;
    require_roles(&admin, &["admin"])?;

    let username = str_field(&payload, &["nombre_usuario", "username", "nombre"])
        .unwrap_or("")
        .trim()
        .to_string();
    let email = str_field(&payload, &["email"])
        .unwrap_or("")
        .trim()
        .to_string();
    let password = str_field(&payload, &["password"]).unwrap_or("");
    let rol_nombre = str_field(&payload, &["rol", "role"])
        .unwrap_or("")
        .trim()
        .to_lowercase();

    if username.is_empty() || email.is_empty() || password.is_empty() || rol_nombre.is_empty() {
        return Err(AppError::bad_request(
            "nombre_usuario/nombre, email, password y rol/role son requeridos",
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

    let rol_id: Option<i32> =
        sqlx::query_scalar("SELECT id FROM roles WHERE LOWER(nombre) = LOWER($1) LIMIT 1")
            .bind(&rol_nombre)
            .fetch_optional(&state.pg)
            .await?;
    let Some(rol_id) = rol_id else {
        return Err(AppError::bad_request(format!(
            "Rol '{rol_nombre}' no existe"
        )));
    };

    let password_hash = hash_password(password)?;
    let user_id: i32 = sqlx::query_scalar(
        r#"INSERT INTO usuarios
           (nombre_usuario, email, password_hash, rol_id, nombre_completo, avatar, titulo, biografia, frase_personal, activo, verificado)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE, FALSE)
           RETURNING id"#,
    )
    .bind(&username)
    .bind(&email)
    .bind(password_hash)
    .bind(rol_id)
    .bind(str_field(&payload, &["nombre_completo"]))
    .bind(str_field(&payload, &["avatar"]))
    .bind(str_field(&payload, &["titulo"]))
    .bind(str_field(&payload, &["bio"]))
    .bind(str_field(&payload, &["frase"]))
    .fetch_one(&state.pg)
    .await?;

    let user = find_user_by_id(&state.pg, user_id)
        .await?
        .ok_or_else(|| AppError::internal("Usuario creado pero no encontrado"))?;

    Ok((
        StatusCode::CREATED,
        Json(json!({
            "id": user.id,
            "nombre_usuario": user.nombre_usuario,
            "email": user.email,
            "rol": user.rol_nombre,
            "activo": user.activo,
        })),
    ))
}

async fn cambiar_rol_usuario(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(user_id): Path<i32>,
    Json(payload): Json<Value>,
) -> ApiResult<Json<Value>> {
    let admin = require_user(&state, &headers).await?;
    require_roles(&admin, &["admin"])?;

    let exists: Option<i32> = sqlx::query_scalar("SELECT id FROM usuarios WHERE id = $1")
        .bind(user_id)
        .fetch_optional(&state.pg)
        .await?;
    if exists.is_none() {
        return Err(AppError::not_found("Usuario no encontrado"));
    }
    let rol_nombre = str_field(&payload, &["rol"])
        .unwrap_or("")
        .trim()
        .to_lowercase();
    if rol_nombre.is_empty() {
        return Err(AppError::bad_request("Rol requerido"));
    }
    let rol_id: Option<i32> =
        sqlx::query_scalar("SELECT id FROM roles WHERE LOWER(nombre) = LOWER($1) LIMIT 1")
            .bind(&rol_nombre)
            .fetch_optional(&state.pg)
            .await?;
    let Some(rol_id) = rol_id else {
        return Err(AppError::bad_request(format!(
            "Rol '{rol_nombre}' no existe"
        )));
    };
    sqlx::query("UPDATE usuarios SET rol_id = $1, updated_at = NOW() WHERE id = $2")
        .bind(rol_id)
        .bind(user_id)
        .execute(&state.pg)
        .await?;
    Ok(Json(json!({ "ok": true })))
}

async fn actualizar_nombre_usuario(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(user_id): Path<i32>,
    Json(payload): Json<Value>,
) -> ApiResult<Json<Value>> {
    let admin = require_user(&state, &headers).await?;
    require_roles(&admin, &["admin"])?;

    let exists: Option<i32> = sqlx::query_scalar("SELECT id FROM usuarios WHERE id = $1")
        .bind(user_id)
        .fetch_optional(&state.pg)
        .await?;
    if exists.is_none() {
        return Err(AppError::not_found("Usuario no encontrado"));
    }
    let nuevo = str_field(&payload, &["nombre_usuario"])
        .unwrap_or("")
        .trim()
        .to_string();
    if nuevo.is_empty() {
        return Err(AppError::bad_request("Nombre requerido"));
    }
    let duplicado: Option<i32> = sqlx::query_scalar(
        "SELECT id FROM usuarios WHERE nombre_usuario = $1 AND id <> $2 LIMIT 1",
    )
    .bind(&nuevo)
    .bind(user_id)
    .fetch_optional(&state.pg)
    .await?;
    if duplicado.is_some() {
        return Err(AppError::bad_request("Nombre de usuario ya existe"));
    }
    sqlx::query("UPDATE usuarios SET nombre_usuario = $1, updated_at = NOW() WHERE id = $2")
        .bind(&nuevo)
        .bind(user_id)
        .execute(&state.pg)
        .await?;
    Ok(Json(json!({ "ok": true, "nombre_usuario": nuevo })))
}

async fn set_activo_usuario(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(user_id): Path<i32>,
    Json(payload): Json<Value>,
) -> ApiResult<Json<Value>> {
    let admin = require_user(&state, &headers).await?;
    require_roles(&admin, &["admin"])?;

    let exists: Option<i32> = sqlx::query_scalar("SELECT id FROM usuarios WHERE id = $1")
        .bind(user_id)
        .fetch_optional(&state.pg)
        .await?;
    if exists.is_none() {
        return Err(AppError::not_found("Usuario no encontrado"));
    }
    let activo = payload
        .get("activo")
        .and_then(|v| v.as_bool())
        .unwrap_or(true);
    sqlx::query("UPDATE usuarios SET activo = $1, updated_at = NOW() WHERE id = $2")
        .bind(activo)
        .bind(user_id)
        .execute(&state.pg)
        .await?;
    Ok(Json(json!({ "activo": activo })))
}

async fn toggle_usuario(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(user_id): Path<i32>,
) -> ApiResult<Json<Value>> {
    let admin = require_user(&state, &headers).await?;
    require_roles(&admin, &["admin"])?;

    let activo: Option<bool> =
        sqlx::query_scalar("SELECT COALESCE(activo, true) FROM usuarios WHERE id = $1")
            .bind(user_id)
            .fetch_optional(&state.pg)
            .await?;
    let Some(activo) = activo else {
        return Err(AppError::not_found("Usuario no encontrado"));
    };
    let nuevo = !activo;
    sqlx::query("UPDATE usuarios SET activo = $1, updated_at = NOW() WHERE id = $2")
        .bind(nuevo)
        .bind(user_id)
        .execute(&state.pg)
        .await?;
    Ok(Json(json!({ "activo": nuevo })))
}

async fn eliminar_usuario(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(user_id): Path<i32>,
) -> ApiResult<StatusCode> {
    let admin = require_user(&state, &headers).await?;
    require_roles(&admin, &["admin"])?;

    let result = sqlx::query("DELETE FROM usuarios WHERE id = $1")
        .bind(user_id)
        .execute(&state.pg)
        .await;
    match result {
        Ok(done) if done.rows_affected() == 0 => Err(AppError::not_found("Usuario no encontrado")),
        Ok(_) => Ok(StatusCode::NO_CONTENT),
        Err(sqlx::Error::Database(db_err)) if db_err.code().as_deref() == Some("23503") => Err(
            AppError::bad_request("No se puede eliminar: el usuario tiene contenido asociado"),
        ),
        Err(err) => Err(err.into()),
    }
}

fn random_password(len: usize) -> String {
    rand::thread_rng()
        .sample_iter(&Alphanumeric)
        .take(len)
        .map(char::from)
        .collect()
}

async fn resetear_password_usuario(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(user_id): Path<i32>,
    body: Bytes,
) -> ApiResult<Json<Value>> {
    let admin = require_user(&state, &headers).await?;
    require_roles(&admin, &["admin"])?;

    let exists: Option<i32> = sqlx::query_scalar("SELECT id FROM usuarios WHERE id = $1")
        .bind(user_id)
        .fetch_optional(&state.pg)
        .await?;
    if exists.is_none() {
        return Err(AppError::not_found("Usuario no encontrado"));
    }

    let custom = if body.is_empty() {
        None
    } else {
        serde_json::from_slice::<Value>(&body)
            .ok()
            .and_then(|v| {
                v.get("password")
                    .and_then(|p| p.as_str())
                    .map(|s| s.to_string())
            })
            .filter(|s| !s.is_empty())
    };
    let temp = custom.is_none();
    let nueva = custom.unwrap_or_else(|| random_password(10));
    let hash = hash_password(&nueva)?;

    sqlx::query("UPDATE usuarios SET password_hash = $1, updated_at = NOW() WHERE id = $2")
        .bind(hash)
        .bind(user_id)
        .execute(&state.pg)
        .await?;

    let mut response = json!({ "ok": true });
    if temp {
        response["temp_password"] = json!(nueva);
    }
    Ok(Json(response))
}

async fn actualizar_perfil_usuario(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(user_id): Path<i32>,
    Json(payload): Json<UserProfileUpdate>,
) -> ApiResult<Json<Value>> {
    let admin = require_user(&state, &headers).await?;
    require_roles(&admin, &["admin"])?;

    let exists: Option<i32> = sqlx::query_scalar("SELECT id FROM usuarios WHERE id = $1")
        .bind(user_id)
        .fetch_optional(&state.pg)
        .await?;
    if exists.is_none() {
        return Err(AppError::not_found("Usuario no encontrado"));
    }
    update_user_profile(&state.pg, user_id, &payload).await?;
    Ok(Json(json!({ "ok": true })))
}

async fn obtener_metricas(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> ApiResult<Json<Value>> {
    let admin = require_user(&state, &headers).await?;
    require_roles(&admin, &["admin"])?;

    let total_noticias: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM noticias")
        .fetch_one(&state.pg)
        .await?;
    let total_vistas: i64 =
        sqlx::query_scalar("SELECT COALESCE(SUM(COALESCE(visitas, 0)), 0)::bigint FROM noticias")
            .fetch_one(&state.pg)
            .await?;

    let cat_rows = sqlx::query(
        r#"SELECT c.nombre,
                  COUNT(n.id) AS articulos,
                  COALESCE(SUM(COALESCE(n.visitas, 0)), 0)::bigint AS vistas
           FROM categorias c
           LEFT JOIN noticias n ON n.categoria_id = c.id
           GROUP BY c.nombre
           ORDER BY vistas DESC"#,
    )
    .fetch_all(&state.pg)
    .await?;
    let por_categoria: Vec<Value> = cat_rows
        .iter()
        .map(|row| {
            json!({
                "categoria": row.get::<String, _>("nombre"),
                "articulos": row.get::<i64, _>("articulos"),
                "vistas": row.get::<i64, _>("vistas"),
            })
        })
        .collect();

    let top_rows = sqlx::query(
        r#"SELECT n.id, n.titulo, n.slug, COALESCE(n.visitas, 0) AS visitas, c.nombre AS categoria
           FROM noticias n
           LEFT JOIN categorias c ON c.id = n.categoria_id
           ORDER BY COALESCE(n.visitas, 0) DESC
           LIMIT 10"#,
    )
    .fetch_all(&state.pg)
    .await?;
    let top_noticias: Vec<Value> = top_rows
        .iter()
        .map(|row| {
            json!({
                "id": row.get::<i32, _>("id"),
                "titulo": row.get::<String, _>("titulo"),
                "slug": row.get::<String, _>("slug"),
                "vistas": row.get::<i32, _>("visitas"),
                "categoria": row.get::<Option<String>, _>("categoria"),
            })
        })
        .collect();

    let editor_rows = sqlx::query(
        r#"SELECT u.nombre_usuario,
                  COUNT(n.id) AS articulos,
                  COALESCE(SUM(COALESCE(n.visitas, 0)), 0)::bigint AS vistas
           FROM usuarios u
           LEFT JOIN noticias n ON n.autor_id = u.id
           GROUP BY u.nombre_usuario
           ORDER BY COUNT(n.id) DESC
           LIMIT 10"#,
    )
    .fetch_all(&state.pg)
    .await?;
    let top_editores: Vec<Value> = editor_rows
        .iter()
        .map(|row| {
            json!({
                "editor": row.get::<String, _>("nombre_usuario"),
                "articulos": row.get::<i64, _>("articulos"),
                "vistas": row.get::<i64, _>("vistas"),
            })
        })
        .collect();

    Ok(Json(json!({
        "total_noticias": total_noticias,
        "total_vistas": total_vistas,
        "por_categoria": por_categoria,
        "top_noticias": top_noticias,
        "top_editores": top_editores,
    })))
}
