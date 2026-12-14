use std::collections::HashMap;

use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode};
use axum::routing::{get, post, put};
use axum::{Json, Router};
use serde_json::{json, Value};
use sqlx::Row;

use crate::auth::{require_roles, require_user};
use crate::error::{ApiResult, AppError};
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route(
            "/api/timeline/categorias",
            get(listar_categorias).post(crear_categoria),
        )
        .route(
            "/api/timeline/categorias/{cat_id}",
            put(actualizar_categoria).delete(eliminar_categoria),
        )
        .route(
            "/api/timeline/eventos",
            get(listar_eventos).post(crear_evento),
        )
        .route(
            "/api/timeline/eventos/{evento_id}",
            put(actualizar_evento).delete(eliminar_evento),
        )
        .route("/api/timeline/participantes", post(crear_participante))
        .route(
            "/api/timeline/participantes/{participante_id}",
            put(actualizar_participante).delete(eliminar_participante),
        )
}

fn payload_i32(payload: &Value, key: &str) -> Option<i32> {
    payload.get(key).and_then(|v| {
        v.as_i64()
            .map(|n| n as i32)
            .or_else(|| v.as_str().and_then(|s| s.parse::<i32>().ok()))
    })
}

fn payload_bool(payload: &Value, key: &str) -> Option<bool> {
    payload.get(key).and_then(|v| {
        v.as_bool()
            .or_else(|| v.as_str().map(|s| s.eq_ignore_ascii_case("true")))
    })
}

async fn listar_categorias(State(state): State<AppState>) -> ApiResult<Json<Vec<Value>>> {
    let rows = sqlx::query("SELECT id, nombre FROM timeline_categorias ORDER BY nombre ASC")
        .fetch_all(&state.pg)
        .await?;
    let categorias = rows
        .iter()
        .map(|row| {
            json!({
                "id": row.get::<i32, _>("id"),
                "nombre": row.get::<String, _>("nombre"),
            })
        })
        .collect();
    Ok(Json(categorias))
}

async fn listar_eventos(State(state): State<AppState>) -> ApiResult<Json<Vec<Value>>> {
    let eventos =
        sqlx::query("SELECT id, anio, titulo_evento FROM timeline_eventos ORDER BY anio DESC")
            .fetch_all(&state.pg)
            .await?;

    let participantes = sqlx::query(
        r#"SELECT p.id, p.evento_id, p.nombre, p.periodo_tiempo,
                  COALESCE(p.es_ganador, false) AS es_ganador, p.imagen_url,
                  p.categoria_id, c.nombre AS categoria_nombre
           FROM timeline_participantes p
           LEFT JOIN timeline_categorias c ON c.id = p.categoria_id
           ORDER BY p.id ASC"#,
    )
    .fetch_all(&state.pg)
    .await?;

    let mut por_evento: HashMap<i32, Vec<Value>> = HashMap::new();
    for row in &participantes {
        let evento_id: i32 = row.get("evento_id");
        por_evento.entry(evento_id).or_default().push(json!({
            "id": row.get::<i32, _>("id"),
            "nombre": row.get::<String, _>("nombre"),
            "periodo_tiempo": row.get::<Option<String>, _>("periodo_tiempo"),
            "es_ganador": row.get::<bool, _>("es_ganador"),
            "imagen_url": row.get::<Option<String>, _>("imagen_url"),
            "categoria_id": row.get::<i32, _>("categoria_id"),
            "categoria_nombre": row.get::<Option<String>, _>("categoria_nombre"),
        }));
    }

    let respuesta = eventos
        .iter()
        .map(|row| {
            let id: i32 = row.get("id");
            json!({
                "id": id,
                "anio": row.get::<i32, _>("anio"),
                "titulo_evento": row.get::<String, _>("titulo_evento"),
                "participantes": por_evento.remove(&id).unwrap_or_default(),
            })
        })
        .collect();
    Ok(Json(respuesta))
}

async fn crear_evento(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<Value>,
) -> ApiResult<(StatusCode, Json<Value>)> {
    let user = require_user(&state, &headers).await?;
    require_roles(&user, &["admin", "editor"])?;

    let anio = payload_i32(&payload, "anio")
        .ok_or_else(|| AppError::bad_request("anio y titulo_evento son requeridos"))?;
    let titulo = payload
        .get("titulo_evento")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim()
        .to_string();
    if titulo.is_empty() {
        return Err(AppError::bad_request("anio y titulo_evento son requeridos"));
    }
    let exists: Option<i32> = sqlx::query_scalar("SELECT id FROM timeline_eventos WHERE anio = $1")
        .bind(anio)
        .fetch_optional(&state.pg)
        .await?;
    if exists.is_some() {
        return Err(AppError::bad_request(format!(
            "Ya existe un evento para el año {anio}"
        )));
    }
    let id: i32 = sqlx::query_scalar(
        "INSERT INTO timeline_eventos (anio, titulo_evento) VALUES ($1, $2) RETURNING id",
    )
    .bind(anio)
    .bind(&titulo)
    .fetch_one(&state.pg)
    .await?;
    Ok((
        StatusCode::CREATED,
        Json(json!({ "id": id, "anio": anio, "titulo_evento": titulo })),
    ))
}

async fn actualizar_evento(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(evento_id): Path<i32>,
    Json(payload): Json<Value>,
) -> ApiResult<Json<Value>> {
    let user = require_user(&state, &headers).await?;
    require_roles(&user, &["admin", "editor"])?;

    let current = sqlx::query("SELECT id, anio, titulo_evento FROM timeline_eventos WHERE id = $1")
        .bind(evento_id)
        .fetch_optional(&state.pg)
        .await?
        .ok_or_else(|| AppError::not_found("Evento no encontrado"))?;

    let mut anio: i32 = current.get("anio");
    let mut titulo: String = current.get("titulo_evento");

    if let Some(nuevo) = payload_i32(&payload, "anio") {
        if nuevo != anio {
            let dup: Option<i32> = sqlx::query_scalar(
                "SELECT id FROM timeline_eventos WHERE anio = $1 AND id <> $2 LIMIT 1",
            )
            .bind(nuevo)
            .bind(evento_id)
            .fetch_optional(&state.pg)
            .await?;
            if dup.is_some() {
                return Err(AppError::bad_request(format!(
                    "Ya existe un evento para el año {nuevo}"
                )));
            }
            anio = nuevo;
        }
    }
    if let Some(nuevo) = payload.get("titulo_evento").and_then(|v| v.as_str()) {
        let nuevo = nuevo.trim();
        if !nuevo.is_empty() {
            titulo = nuevo.to_string();
        }
    }

    sqlx::query("UPDATE timeline_eventos SET anio = $1, titulo_evento = $2 WHERE id = $3")
        .bind(anio)
        .bind(&titulo)
        .bind(evento_id)
        .execute(&state.pg)
        .await?;

    Ok(Json(json!({
        "id": evento_id,
        "anio": anio,
        "titulo_evento": titulo,
    })))
}

async fn eliminar_evento(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(evento_id): Path<i32>,
) -> ApiResult<StatusCode> {
    let user = require_user(&state, &headers).await?;
    require_roles(&user, &["admin"])?;

    let exists: Option<i32> = sqlx::query_scalar("SELECT id FROM timeline_eventos WHERE id = $1")
        .bind(evento_id)
        .fetch_optional(&state.pg)
        .await?;
    if exists.is_none() {
        return Err(AppError::not_found("Evento no encontrado"));
    }
    let mut tx = state.pg.begin().await?;
    sqlx::query("DELETE FROM timeline_participantes WHERE evento_id = $1")
        .bind(evento_id)
        .execute(&mut *tx)
        .await?;
    sqlx::query("DELETE FROM timeline_eventos WHERE id = $1")
        .bind(evento_id)
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;
    Ok(StatusCode::NO_CONTENT)
}

async fn crear_participante(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<Value>,
) -> ApiResult<(StatusCode, Json<Value>)> {
    let user = require_user(&state, &headers).await?;
    require_roles(&user, &["admin", "editor"])?;

    let evento_id = payload_i32(&payload, "evento_id")
        .ok_or_else(|| AppError::bad_request("evento_id, categoria_id y nombre son requeridos"))?;
    let categoria_id = payload_i32(&payload, "categoria_id")
        .ok_or_else(|| AppError::bad_request("evento_id, categoria_id y nombre son requeridos"))?;
    let nombre = payload
        .get("nombre")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim()
        .to_string();
    if nombre.is_empty() {
        return Err(AppError::bad_request(
            "evento_id, categoria_id y nombre son requeridos",
        ));
    }

    let ev: Option<i32> = sqlx::query_scalar("SELECT id FROM timeline_eventos WHERE id = $1")
        .bind(evento_id)
        .fetch_optional(&state.pg)
        .await?;
    if ev.is_none() {
        return Err(AppError::not_found("Evento no encontrado"));
    }
    let cat: Option<i32> = sqlx::query_scalar("SELECT id FROM timeline_categorias WHERE id = $1")
        .bind(categoria_id)
        .fetch_optional(&state.pg)
        .await?;
    if cat.is_none() {
        return Err(AppError::not_found("Categoría no encontrada"));
    }

    let periodo = payload
        .get("periodo_tiempo")
        .and_then(|v| v.as_str())
        .filter(|s| !s.is_empty());
    let es_ganador = payload_bool(&payload, "es_ganador").unwrap_or(false);
    let imagen = payload
        .get("imagen_url")
        .and_then(|v| v.as_str())
        .filter(|s| !s.trim().is_empty());

    let id: i32 = sqlx::query_scalar(
        r#"INSERT INTO timeline_participantes
           (evento_id, categoria_id, nombre, periodo_tiempo, es_ganador, imagen_url)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING id"#,
    )
    .bind(evento_id)
    .bind(categoria_id)
    .bind(&nombre)
    .bind(periodo)
    .bind(es_ganador)
    .bind(imagen)
    .fetch_one(&state.pg)
    .await?;

    Ok((
        StatusCode::CREATED,
        Json(json!({
            "id": id,
            "nombre": nombre,
            "evento_id": evento_id,
            "categoria_id": categoria_id,
        })),
    ))
}

async fn actualizar_participante(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(participante_id): Path<i32>,
    Json(payload): Json<Value>,
) -> ApiResult<Json<Value>> {
    let user = require_user(&state, &headers).await?;
    require_roles(&user, &["admin", "editor"])?;

    let current = sqlx::query(
        r#"SELECT id, evento_id, categoria_id, nombre, periodo_tiempo,
                  COALESCE(es_ganador, false) AS es_ganador, imagen_url
           FROM timeline_participantes WHERE id = $1"#,
    )
    .bind(participante_id)
    .fetch_optional(&state.pg)
    .await?
    .ok_or_else(|| AppError::not_found("Participante no encontrado"))?;

    let mut evento_id: i32 = current.get("evento_id");
    let mut categoria_id: i32 = current.get("categoria_id");
    let mut nombre: String = current.get("nombre");
    let mut periodo: Option<String> = current.get("periodo_tiempo");
    let mut es_ganador: bool = current.get("es_ganador");
    let mut imagen: Option<String> = current.get("imagen_url");

    if let Some(v) = payload.get("nombre").and_then(|v| v.as_str()) {
        nombre = v.to_string();
    }
    if payload.get("periodo_tiempo").is_some() {
        periodo = payload
            .get("periodo_tiempo")
            .and_then(|v| v.as_str())
            .map(|s| s.to_string());
    }
    if payload.get("imagen_url").is_some() {
        imagen = payload
            .get("imagen_url")
            .and_then(|v| v.as_str())
            .map(|s| s.to_string());
    }
    if let Some(v) = payload_bool(&payload, "es_ganador") {
        es_ganador = v;
    }
    if let Some(v) = payload_i32(&payload, "categoria_id") {
        let cat: Option<i32> =
            sqlx::query_scalar("SELECT id FROM timeline_categorias WHERE id = $1")
                .bind(v)
                .fetch_optional(&state.pg)
                .await?;
        if cat.is_none() {
            return Err(AppError::not_found("Categoría no encontrada"));
        }
        categoria_id = v;
    }
    if let Some(v) = payload_i32(&payload, "evento_id") {
        let ev: Option<i32> = sqlx::query_scalar("SELECT id FROM timeline_eventos WHERE id = $1")
            .bind(v)
            .fetch_optional(&state.pg)
            .await?;
        if ev.is_none() {
            return Err(AppError::not_found("Evento no encontrado"));
        }
        evento_id = v;
    }

    sqlx::query(
        r#"UPDATE timeline_participantes
           SET evento_id = $1, categoria_id = $2, nombre = $3, periodo_tiempo = $4,
               es_ganador = $5, imagen_url = $6
           WHERE id = $7"#,
    )
    .bind(evento_id)
    .bind(categoria_id)
    .bind(&nombre)
    .bind(&periodo)
    .bind(es_ganador)
    .bind(&imagen)
    .bind(participante_id)
    .execute(&state.pg)
    .await?;

    Ok(Json(json!({
        "id": participante_id,
        "nombre": nombre,
        "es_ganador": es_ganador,
    })))
}

async fn eliminar_participante(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(participante_id): Path<i32>,
) -> ApiResult<StatusCode> {
    let user = require_user(&state, &headers).await?;
    require_roles(&user, &["admin", "editor"])?;

    let done = sqlx::query("DELETE FROM timeline_participantes WHERE id = $1")
        .bind(participante_id)
        .execute(&state.pg)
        .await?;
    if done.rows_affected() == 0 {
        return Err(AppError::not_found("Participante no encontrado"));
    }
    Ok(StatusCode::NO_CONTENT)
}

async fn crear_categoria(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<Value>,
) -> ApiResult<(StatusCode, Json<Value>)> {
    let user = require_user(&state, &headers).await?;
    require_roles(&user, &["admin", "editor"])?;

    let nombre = payload
        .get("nombre")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim()
        .to_string();
    if nombre.is_empty() {
        return Err(AppError::bad_request("nombre es requerido"));
    }
    let id: i32 =
        sqlx::query_scalar("INSERT INTO timeline_categorias (nombre) VALUES ($1) RETURNING id")
            .bind(&nombre)
            .fetch_one(&state.pg)
            .await?;
    Ok((
        StatusCode::CREATED,
        Json(json!({ "id": id, "nombre": nombre })),
    ))
}

async fn actualizar_categoria(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(cat_id): Path<i32>,
    Json(payload): Json<Value>,
) -> ApiResult<Json<Value>> {
    let user = require_user(&state, &headers).await?;
    require_roles(&user, &["admin", "editor"])?;

    let current: Option<String> =
        sqlx::query_scalar("SELECT nombre FROM timeline_categorias WHERE id = $1")
            .bind(cat_id)
            .fetch_optional(&state.pg)
            .await?;
    let Some(current) = current else {
        return Err(AppError::not_found("Categoría no encontrada"));
    };
    let nombre = payload
        .get("nombre")
        .and_then(|v| v.as_str())
        .map(|s| s.trim())
        .filter(|s| !s.is_empty())
        .unwrap_or(&current)
        .to_string();
    sqlx::query("UPDATE timeline_categorias SET nombre = $1 WHERE id = $2")
        .bind(&nombre)
        .bind(cat_id)
        .execute(&state.pg)
        .await?;
    Ok(Json(json!({ "id": cat_id, "nombre": nombre })))
}

async fn eliminar_categoria(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(cat_id): Path<i32>,
) -> ApiResult<StatusCode> {
    let user = require_user(&state, &headers).await?;
    require_roles(&user, &["admin"])?;

    let exists: Option<i32> =
        sqlx::query_scalar("SELECT id FROM timeline_categorias WHERE id = $1")
            .bind(cat_id)
            .fetch_optional(&state.pg)
            .await?;
    if exists.is_none() {
        return Err(AppError::not_found("Categoría no encontrada"));
    }
    let en_uso: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM timeline_participantes WHERE categoria_id = $1")
            .bind(cat_id)
            .fetch_one(&state.pg)
            .await?;
    if en_uso > 0 {
        return Err(AppError::conflict(
            "No se puede eliminar: hay participantes usando esta categoría",
        ));
    }
    sqlx::query("DELETE FROM timeline_categorias WHERE id = $1")
        .bind(cat_id)
        .execute(&state.pg)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}
