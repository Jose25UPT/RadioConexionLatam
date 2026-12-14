use axum::body::Bytes;
use axum::extract::{Multipart, Path, Query, State};
use axum::http::{header, HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use image::codecs::jpeg::JpegEncoder;
use image::imageops::FilterType;
use serde::Deserialize;
use serde_json::{json, Value};
use sqlx::Row;
use uuid::Uuid;

use crate::auth::{has_role, require_roles, require_user};
use crate::error::{ApiResult, AppError};
use crate::state::AppState;

const MAX_IMAGE_SIZE: usize = 5 * 1024 * 1024;
const MAX_AVATAR_SIZE: usize = 2 * 1024 * 1024;
const MAX_WIDTH: u32 = 1600;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/api/uploads/imagen", post(subir_imagen))
        .route(
            "/api/uploads/images/{filename}",
            get(obtener_imagen).delete(eliminar_imagen),
        )
        .route("/uploads/images/{filename}", get(obtener_imagen))
        .route(
            "/api/uploads/blob/usuario/{usuario_id}",
            get(obtener_avatar_blob),
        )
        .route(
            "/api/uploads/blob/noticia/{noticia_id}",
            get(obtener_imagen_blob),
        )
}

fn is_safe_filename(filename: &str) -> bool {
    !filename.is_empty()
        && !filename.contains('/')
        && !filename.contains('\\')
        && !filename.contains("..")
        && filename
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.'))
}

fn process_image(bytes: Vec<u8>) -> Result<Vec<u8>, String> {
    let img = image::load_from_memory(&bytes).map_err(|e| format!("Imagen inválida: {e}"))?;
    let (w, h) = image::GenericImageView::dimensions(&img);
    let img = if w > MAX_WIDTH {
        let new_h = ((h as f64) * (MAX_WIDTH as f64) / (w as f64))
            .round()
            .max(1.0) as u32;
        img.resize_exact(MAX_WIDTH, new_h, FilterType::Lanczos3)
    } else {
        img
    };
    let rgb = img.to_rgb8();
    let mut out = Vec::new();
    let mut encoder = JpegEncoder::new_with_quality(&mut out, 85);
    encoder
        .encode_image(&rgb)
        .map_err(|e| format!("No se pudo optimizar la imagen: {e}"))?;
    Ok(out)
}

#[derive(Debug, Deserialize, Default)]
struct UploadQuery {
    usuario_id: Option<i32>,
    noticia_id: Option<i32>,
}

async fn subir_imagen(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(params): Query<UploadQuery>,
    mut multipart: Multipart,
) -> ApiResult<Json<Value>> {
    let user = require_user(&state, &headers).await?;

    if let Some(uid) = params.usuario_id {
        if uid != user.id && !has_role(&user, "admin") {
            return Err(AppError::forbidden(
                "No puedes cambiar el avatar de otro usuario",
            ));
        }
    }
    if params.noticia_id.is_some() && params.usuario_id.is_none() {
        require_roles(&user, &["admin", "editor", "internacional"])?;
    }

    let mut file_bytes: Option<Bytes> = None;
    let mut original_name = "imagen".to_string();

    while let Some(field) = multipart
        .next_field()
        .await
        .map_err(|e| AppError::bad_request(format!("Formulario multipart inválido: {e}")))?
    {
        let name = field.name().unwrap_or("").to_string();
        if name == "file" {
            original_name = field.file_name().unwrap_or("imagen").to_string();
            let bytes = field
                .bytes()
                .await
                .map_err(|e| AppError::bad_request(format!("No se pudo leer el archivo: {e}")))?;
            file_bytes = Some(bytes);
        }
    }

    let bytes =
        file_bytes.ok_or_else(|| AppError::bad_request("Falta el archivo (campo 'file')"))?;
    let limit = if params.usuario_id.is_some() {
        MAX_AVATAR_SIZE
    } else {
        MAX_IMAGE_SIZE
    };
    if bytes.len() > limit {
        let label = if params.usuario_id.is_some() {
            "2MB"
        } else {
            "5MB"
        };
        return Err(AppError::bad_request(format!(
            "El archivo es demasiado grande. Máximo {label}."
        )));
    }

    if let Some(uid) = params.usuario_id {
        let exists: Option<i32> = sqlx::query_scalar("SELECT id FROM usuarios WHERE id = $1")
            .bind(uid)
            .fetch_optional(&state.pg)
            .await?;
        if exists.is_none() {
            return Err(AppError::not_found("Usuario no encontrado"));
        }
    }
    if let Some(nid) = params.noticia_id {
        let exists: Option<i32> = sqlx::query_scalar("SELECT id FROM noticias WHERE id = $1")
            .bind(nid)
            .fetch_optional(&state.pg)
            .await?;
        if exists.is_none() {
            return Err(AppError::not_found("Noticia no encontrada"));
        }
    }

    let input = bytes.to_vec();
    let processed = tokio::task::spawn_blocking(move || process_image(input))
        .await
        .map_err(|e| AppError::internal(format!("Error procesando imagen: {e}")))?
        .map_err(AppError::bad_request)?;

    let unique_filename = format!("{}.jpg", Uuid::new_v4());
    let images_dir = state.config.uploads_dir.join("images");
    tokio::fs::create_dir_all(&images_dir)
        .await
        .map_err(|e| AppError::internal(format!("No se pudo crear carpeta de uploads: {e}")))?;
    let final_path = images_dir.join(&unique_filename);
    tokio::fs::write(&final_path, &processed)
        .await
        .map_err(|e| AppError::internal(format!("No se pudo guardar la imagen: {e}")))?;

    let image_url = format!("/api/uploads/images/{unique_filename}");

    if params.usuario_id.is_some() || params.noticia_id.is_some() {
        let mut tx = state.pg.begin().await?;
        if let Some(uid) = params.usuario_id {
            sqlx::query("UPDATE usuarios SET avatar = $1, updated_at = NOW() WHERE id = $2")
                .bind(&image_url)
                .bind(uid)
                .execute(&mut *tx)
                .await?;
        }
        if let Some(nid) = params.noticia_id {
            sqlx::query(
                "UPDATE noticias SET imagen_principal = $1, updated_at = NOW() WHERE id = $2",
            )
            .bind(&image_url)
            .bind(nid)
            .execute(&mut *tx)
            .await?;
        }
        if let Err(err) = tx.commit().await {
            let _ = tokio::fs::remove_file(&final_path).await;
            return Err(err.into());
        }
    }

    Ok(Json(json!({
        "success": true,
        "url": image_url,
        "filename": unique_filename,
        "original_name": original_name,
        "size": processed.len(),
    })))
}

async fn obtener_imagen(
    State(state): State<AppState>,
    Path(filename): Path<String>,
) -> ApiResult<Response> {
    if !is_safe_filename(&filename) {
        return Err(AppError::not_found("Imagen no encontrada"));
    }
    let path = state.config.uploads_dir.join("images").join(&filename);
    let bytes = tokio::fs::read(&path)
        .await
        .map_err(|_| AppError::not_found("Imagen no encontrada"))?;
    let mime = mime_guess::from_path(&path)
        .first_or_octet_stream()
        .essence_str()
        .to_string();
    Ok((
        StatusCode::OK,
        [
            (header::CONTENT_TYPE, mime),
            (
                header::CACHE_CONTROL,
                "public, max-age=31536000, immutable".to_string(),
            ),
        ],
        bytes,
    )
        .into_response())
}

async fn obtener_avatar_blob(
    State(state): State<AppState>,
    Path(usuario_id): Path<i32>,
) -> ApiResult<Response> {
    let row = sqlx::query("SELECT avatar_blob FROM usuarios WHERE id = $1")
        .bind(usuario_id)
        .fetch_optional(&state.pg)
        .await?;
    let Some(row) = row else {
        return Err(AppError::not_found("Avatar no encontrado"));
    };
    let blob: Option<Vec<u8>> = row.try_get("avatar_blob").ok().flatten();
    let Some(blob) = blob.filter(|b| !b.is_empty()) else {
        return Err(AppError::not_found("Avatar no encontrado"));
    };
    Ok((
        StatusCode::OK,
        [
            (header::CONTENT_TYPE, "image/jpeg".to_string()),
            (header::CACHE_CONTROL, "public, max-age=86400".to_string()),
        ],
        blob,
    )
        .into_response())
}

async fn obtener_imagen_blob(
    State(state): State<AppState>,
    Path(noticia_id): Path<i32>,
) -> ApiResult<Response> {
    let row = sqlx::query("SELECT imagen_blob FROM noticias WHERE id = $1")
        .bind(noticia_id)
        .fetch_optional(&state.pg)
        .await?;
    let Some(row) = row else {
        return Err(AppError::not_found("Imagen de noticia no encontrada"));
    };
    let blob: Option<Vec<u8>> = row.try_get("imagen_blob").ok().flatten();
    let Some(blob) = blob.filter(|b| !b.is_empty()) else {
        return Err(AppError::not_found("Imagen de noticia no encontrada"));
    };
    Ok((
        StatusCode::OK,
        [
            (header::CONTENT_TYPE, "image/jpeg".to_string()),
            (header::CACHE_CONTROL, "public, max-age=86400".to_string()),
        ],
        blob,
    )
        .into_response())
}

async fn eliminar_imagen(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(filename): Path<String>,
) -> ApiResult<Json<Value>> {
    let user = require_user(&state, &headers).await?;
    require_roles(&user, &["admin", "editor", "internacional"])?;

    if !is_safe_filename(&filename) {
        return Err(AppError::not_found("Imagen no encontrada"));
    }
    let path = state.config.uploads_dir.join("images").join(&filename);
    if tokio::fs::metadata(&path).await.is_err() {
        return Err(AppError::not_found("Imagen no encontrada"));
    }
    tokio::fs::remove_file(&path)
        .await
        .map_err(|e| AppError::internal(format!("Error eliminando imagen: {e}")))?;
    Ok(Json(json!({
        "success": true,
        "message": "Imagen eliminada correctamente",
    })))
}
