use axum::extract::{Path, Query, State};
use axum::http::{HeaderMap, StatusCode};
use axum::routing::{get, put};
use axum::{Json, Router};
use serde::Deserialize;
use serde_json::{json, Value};
use sqlx::PgPool;

use crate::auth::{has_role, require_roles, require_user};
use crate::error::{ApiResult, AppError};
use crate::models::{NotaRow, NOTA_SELECT};
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/api/notas", get(listar_notas).post(crear_nota))
        .route("/api/notas/", get(listar_notas).post(crear_nota))
        .route("/api/notas/total", get(total_notas))
        .route("/api/notas/mis-notas", get(mis_notas))
        .route(
            "/api/notas/{nota_id}",
            put(actualizar_nota).delete(eliminar_nota),
        )
}

async fn fetch_nota(pg: &PgPool, id: i32) -> ApiResult<Option<NotaRow>> {
    let sql = format!("{NOTA_SELECT} WHERE n.id = $1 LIMIT 1");
    Ok(sqlx::query_as::<_, NotaRow>(&sql)
        .bind(id)
        .fetch_optional(pg)
        .await?)
}

#[derive(Debug, Deserialize, Default)]
struct ListQuery {
    limite: Option<i64>,
    offset: Option<i64>,
}

async fn listar_notas(
    State(state): State<AppState>,
    Query(params): Query<ListQuery>,
) -> ApiResult<Json<Vec<Value>>> {
    let limite = params.limite.unwrap_or(20).clamp(0, 50);
    let offset = params.offset.unwrap_or(0).max(0);

    let sql = format!(
        "{NOTA_SELECT} WHERE COALESCE(n.activa, true) = TRUE ORDER BY n.created_at DESC LIMIT $1 OFFSET $2"
    );
    let rows = sqlx::query_as::<_, NotaRow>(&sql)
        .bind(limite)
        .bind(offset)
        .fetch_all(&state.pg)
        .await?;
    Ok(Json(rows.into_iter().map(NotaRow::into_json).collect()))
}

async fn total_notas(State(state): State<AppState>) -> ApiResult<Json<Value>> {
    let total: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM notas WHERE COALESCE(activa, true) = TRUE")
            .fetch_one(&state.pg)
            .await?;
    Ok(Json(json!({ "total": total })))
}

async fn mis_notas(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> ApiResult<Json<Vec<Value>>> {
    let user = require_user(&state, &headers).await?;
    let es_admin = has_role(&user, "admin");

    let rows = if es_admin {
        let sql = format!("{NOTA_SELECT} ORDER BY n.created_at DESC");
        sqlx::query_as::<_, NotaRow>(&sql)
            .fetch_all(&state.pg)
            .await?
    } else {
        let sql = format!("{NOTA_SELECT} WHERE n.autor_id = $1 ORDER BY n.created_at DESC");
        sqlx::query_as::<_, NotaRow>(&sql)
            .bind(user.id)
            .fetch_all(&state.pg)
            .await?
    };
    Ok(Json(rows.into_iter().map(NotaRow::into_json).collect()))
}

#[derive(Debug, Deserialize)]
struct NotaPayload {
    contenido: Option<String>,
}

async fn crear_nota(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<NotaPayload>,
) -> ApiResult<(StatusCode, Json<Value>)> {
    let user = require_user(&state, &headers).await?;
    require_roles(&user, &["admin", "editor", "internacional"])?;

    let contenido = payload.contenido.unwrap_or_default();
    if contenido.trim().is_empty() {
        return Err(AppError::bad_request("El contenido es requerido"));
    }
    if contenido.chars().count() > 2000 {
        return Err(AppError::bad_request(
            "El contenido no puede superar los 2000 caracteres",
        ));
    }

    let id: i32 = sqlx::query_scalar(
        "INSERT INTO notas (contenido, autor_id, activa) VALUES ($1, $2, TRUE) RETURNING id",
    )
    .bind(&contenido)
    .bind(user.id)
    .fetch_one(&state.pg)
    .await?;

    let row = fetch_nota(&state.pg, id)
        .await?
        .ok_or_else(|| AppError::internal("Nota creada pero no encontrada"))?;
    Ok((StatusCode::CREATED, Json(row.into_json())))
}

async fn actualizar_nota(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(nota_id): Path<i32>,
    Json(payload): Json<NotaPayload>,
) -> ApiResult<Json<Value>> {
    let user = require_user(&state, &headers).await?;
    require_roles(&user, &["admin", "editor", "internacional"])?;

    let row = fetch_nota(&state.pg, nota_id)
        .await?
        .ok_or_else(|| AppError::not_found("Nota no encontrada"))?;
    if !has_role(&user, "admin") && row.autor_id != user.id {
        return Err(AppError::forbidden(
            "No puedes editar notas de otros editores",
        ));
    }
    if let Some(contenido) = payload.contenido {
        if contenido.chars().count() > 2000 {
            return Err(AppError::bad_request(
                "El contenido no puede superar los 2000 caracteres",
            ));
        }
        sqlx::query("UPDATE notas SET contenido = $1, updated_at = NOW() WHERE id = $2")
            .bind(&contenido)
            .bind(nota_id)
            .execute(&state.pg)
            .await?;
    }
    let updated = fetch_nota(&state.pg, nota_id)
        .await?
        .ok_or_else(|| AppError::not_found("Nota no encontrada"))?;
    Ok(Json(updated.into_json()))
}

async fn eliminar_nota(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(nota_id): Path<i32>,
) -> ApiResult<StatusCode> {
    let user = require_user(&state, &headers).await?;
    require_roles(&user, &["admin", "editor", "internacional"])?;

    let row = fetch_nota(&state.pg, nota_id)
        .await?
        .ok_or_else(|| AppError::not_found("Nota no encontrada"))?;
    if !has_role(&user, "admin") && row.autor_id != user.id {
        return Err(AppError::forbidden(
            "No puedes eliminar notas de otros editores",
        ));
    }
    sqlx::query("DELETE FROM notas WHERE id = $1")
        .bind(nota_id)
        .execute(&state.pg)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}
