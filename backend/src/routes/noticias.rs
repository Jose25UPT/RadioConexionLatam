use axum::extract::{Path, Query, State};
use axum::http::{HeaderMap, StatusCode};
use axum::routing::{get, post};
use axum::{Json, Router};
use chrono::{NaiveDate, Utc};
use serde::Deserialize;
use serde_json::{json, Value};
use sqlx::{PgPool, Postgres, QueryBuilder, Row};

use crate::auth::{has_role, require_roles, require_user};
use crate::error::{ApiResult, AppError};
use crate::models::{NoticiaRespuesta, NoticiaRow, NOTICIA_SELECT};
use crate::state::AppState;
use crate::utils::{reading_time, sanitize_html, slugify};

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/api/noticias", get(listar_noticias).post(crear_noticia))
        .route("/api/noticias/", get(listar_noticias).post(crear_noticia))
        .route(
            "/api/noticias/categorias",
            get(listar_categorias)
                .post(crear_categoria)
                .delete(eliminar_categoria),
        )
        .route(
            "/api/noticias/categorias/",
            get(listar_categorias)
                .post(crear_categoria)
                .delete(eliminar_categoria),
        )
        .route("/api/noticias/tags", get(listar_tags))
        .route("/api/noticias/tags/", get(listar_tags))
        .route(
            "/api/noticias/estadisticas/resumen",
            get(estadisticas_resumen),
        )
        .route("/api/noticias/admin/all", get(listar_noticias_admin))
        .route(
            "/api/noticias/admin/{noticia_id}",
            get(obtener_noticia_admin),
        )
        .route("/api/noticias/slug/{slug}", get(obtener_noticia_por_slug))
        .route("/api/noticias/{noticia_id}/vista", post(registrar_vista))
        .route("/api/noticias/{noticia_id}/like", post(dar_like))
        .route(
            "/api/noticias/{noticia_id}/historial",
            get(obtener_historial_noticia),
        )
        .route(
            "/api/noticias/{noticia_id}",
            get(obtener_noticia)
                .put(actualizar_noticia)
                .delete(eliminar_noticia),
        )
}

async fn fetch_noticia_by_id(pg: &PgPool, id: i32) -> ApiResult<Option<NoticiaRow>> {
    let sql = format!("{NOTICIA_SELECT} WHERE n.id = $1 LIMIT 1");
    Ok(sqlx::query_as::<_, NoticiaRow>(&sql)
        .bind(id)
        .fetch_optional(pg)
        .await?)
}

async fn fetch_noticia_by_slug(pg: &PgPool, slug: &str) -> ApiResult<Option<NoticiaRow>> {
    let sql = format!("{NOTICIA_SELECT} WHERE n.slug = $1 LIMIT 1");
    Ok(sqlx::query_as::<_, NoticiaRow>(&sql)
        .bind(slug)
        .fetch_optional(pg)
        .await?)
}

fn is_publicada(row: &NoticiaRow) -> bool {
    match row.estado_nombre.as_deref() {
        Some(estado) => estado.trim().eq_ignore_ascii_case("publicado"),
        None => true,
    }
}

async fn resolve_categoria(pg: &PgPool, nombre: &str) -> ApiResult<i32> {
    let nombre = nombre.trim();
    let slug = slugify(nombre);
    let existing: Option<i32> =
        sqlx::query_scalar("SELECT id FROM categorias WHERE slug = $1 LIMIT 1")
            .bind(&slug)
            .fetch_optional(pg)
            .await?;
    if let Some(id) = existing {
        return Ok(id);
    }
    let id: i32 = sqlx::query_scalar(
        r#"INSERT INTO categorias (nombre, slug, activa)
           VALUES ($1, $2, TRUE)
           ON CONFLICT (slug) DO UPDATE SET nombre = categorias.nombre
           RETURNING id"#,
    )
    .bind(nombre)
    .bind(&slug)
    .fetch_one(pg)
    .await?;
    Ok(id)
}

async fn resolve_estado(pg: &PgPool, nombre: &str) -> ApiResult<i32> {
    let clean = nombre.trim().to_lowercase();
    let clean = if clean.is_empty() {
        "publicado".to_string()
    } else {
        clean
    };
    let existing: Option<i32> = sqlx::query_scalar(
        "SELECT id FROM estados_noticia WHERE LOWER(nombre) = LOWER($1) LIMIT 1",
    )
    .bind(&clean)
    .fetch_optional(pg)
    .await?;
    if let Some(id) = existing {
        return Ok(id);
    }
    let id: i32 = sqlx::query_scalar(
        r#"INSERT INTO estados_noticia (nombre, descripcion, activo)
           VALUES ($1, $1, TRUE)
           ON CONFLICT (nombre) DO UPDATE SET nombre = estados_noticia.nombre
           RETURNING id"#,
    )
    .bind(&clean)
    .fetch_one(pg)
    .await?;
    Ok(id)
}

async fn slug_free(pg: &PgPool, slug: &str, exclude_id: Option<i32>) -> ApiResult<bool> {
    let existing: Option<i32> = sqlx::query_scalar(
        "SELECT id FROM noticias WHERE slug = $1 AND ($2::integer IS NULL OR id <> $2) LIMIT 1",
    )
    .bind(slug)
    .bind(exclude_id)
    .fetch_optional(pg)
    .await?;
    Ok(existing.is_none())
}

async fn unique_slug(pg: &PgPool, base: &str, exclude_id: Option<i32>) -> ApiResult<String> {
    let trimmed: String = base.chars().take(300).collect();
    let base = trimmed.trim_matches('-').to_string();
    let base = if base.is_empty() {
        "noticia".to_string()
    } else {
        base
    };
    if slug_free(pg, &base, exclude_id).await? {
        return Ok(base);
    }
    for n in 1..10_000 {
        let candidate = format!("{base}-{n}");
        if slug_free(pg, &candidate, exclude_id).await? {
            return Ok(candidate);
        }
    }
    Ok(format!("{base}-{}", uuid::Uuid::new_v4()))
}

fn normalize_image_url(raw: Option<String>) -> ApiResult<Option<String>> {
    let Some(raw) = raw else {
        return Ok(None);
    };
    let value = raw.trim().to_string();
    if value.is_empty() {
        return Ok(None);
    }
    let lower = value.to_lowercase();
    let valid = lower.starts_with("http://")
        || lower.starts_with("https://")
        || value.starts_with('/')
        || lower.starts_with("data:image/");
    if !valid {
        return Err(AppError::bad_request(
            "URL de imagen inválida: usa una URL http(s) o una ruta interna",
        ));
    }
    Ok(Some(value))
}

#[derive(Debug, Deserialize, Default)]
struct ListQuery {
    categoria: Option<String>,
    destacada: Option<bool>,
    buscar: Option<String>,
    autor_id: Option<i32>,
    limite: Option<i64>,
    offset: Option<i64>,
    es_internacional: Option<bool>,
}

async fn listar_noticias(
    State(state): State<AppState>,
    Query(params): Query<ListQuery>,
) -> ApiResult<Json<Vec<NoticiaRespuesta>>> {
    let limite = params.limite.unwrap_or(20).clamp(0, 500);
    let offset = params.offset.unwrap_or(0).max(0);

    let mut qb: QueryBuilder<Postgres> = QueryBuilder::new(NOTICIA_SELECT);
    qb.push(" WHERE (LOWER(COALESCE(e.nombre, '')) = 'publicado' OR n.estado_id IS NULL)");

    if let Some(categoria) = params.categoria.as_deref() {
        let cat = categoria.trim();
        if !cat.is_empty() && !cat.eq_ignore_ascii_case("todas") {
            qb.push(" AND LOWER(c.nombre) = ")
                .push_bind(cat.to_lowercase());
        }
    }
    if let Some(destacada) = params.destacada {
        qb.push(" AND n.destacada = ").push_bind(destacada);
    }
    if let Some(autor_id) = params.autor_id {
        qb.push(" AND n.autor_id = ").push_bind(autor_id);
    }
    if let Some(buscar) = params
        .buscar
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        let pattern = format!("%{buscar}%");
        qb.push(" AND (n.titulo ILIKE ")
            .push_bind(pattern.clone())
            .push(" OR n.contenido ILIKE ")
            .push_bind(pattern.clone())
            .push(" OR COALESCE(n.resumen, '') ILIKE ")
            .push_bind(pattern)
            .push(")");
    }
    if let Some(es_internacional) = params.es_internacional {
        if es_internacional {
            qb.push(" AND r.nombre = 'internacional'");
        } else {
            qb.push(" AND COALESCE(r.nombre, '') <> 'internacional'");
        }
    }

    qb.push(" ORDER BY n.fecha_publicacion DESC, n.id DESC LIMIT ")
        .push_bind(limite)
        .push(" OFFSET ")
        .push_bind(offset);

    let rows = qb
        .build_query_as::<NoticiaRow>()
        .fetch_all(&state.pg)
        .await?;
    Ok(Json(
        rows.into_iter().map(NoticiaRow::into_respuesta).collect(),
    ))
}

async fn obtener_noticia_por_slug(
    State(state): State<AppState>,
    Path(slug): Path<String>,
) -> ApiResult<Json<NoticiaRespuesta>> {
    let row = fetch_noticia_by_slug(&state.pg, &slug)
        .await?
        .ok_or_else(|| AppError::not_found("Noticia no encontrada"))?;
    if !is_publicada(&row) {
        return Err(AppError::not_found("Noticia no encontrada"));
    }
    Ok(Json(row.into_respuesta()))
}

async fn obtener_noticia(
    State(state): State<AppState>,
    Path(noticia_id): Path<i32>,
) -> ApiResult<Json<NoticiaRespuesta>> {
    let row = fetch_noticia_by_id(&state.pg, noticia_id)
        .await?
        .ok_or_else(|| AppError::not_found("Noticia no encontrada"))?;
    if !is_publicada(&row) {
        return Err(AppError::not_found("Noticia no encontrada"));
    }
    Ok(Json(row.into_respuesta()))
}

#[derive(Debug, Deserialize)]
struct NombreQuery {
    nombre: String,
}

async fn listar_categorias(State(state): State<AppState>) -> ApiResult<Json<Vec<String>>> {
    let rows = sqlx::query_scalar::<_, String>(
        r#"SELECT nombre FROM categorias
           WHERE COALESCE(activa, true) = TRUE
           ORDER BY COALESCE(orden_display, 0), nombre"#,
    )
    .fetch_all(&state.pg)
    .await?;
    Ok(Json(rows))
}

async fn crear_categoria(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(params): Query<NombreQuery>,
) -> ApiResult<(StatusCode, Json<Value>)> {
    let user = require_user(&state, &headers).await?;
    require_roles(&user, &["admin", "editor", "internacional"])?;

    let nombre = params.nombre.trim().to_string();
    if nombre.is_empty() {
        return Err(AppError::bad_request("El nombre no puede estar vacío"));
    }
    let slug = slugify(&nombre);
    let existing = sqlx::query(
        "SELECT id, nombre, COALESCE(activa, true) AS activa FROM categorias WHERE slug = $1 LIMIT 1",
    )
    .bind(&slug)
    .fetch_optional(&state.pg)
    .await?;

    if let Some(row) = existing {
        let id: i32 = row.get("id");
        let nombre_existente: String = row.get("nombre");
        let activa: bool = row.get("activa");
        if !activa {
            sqlx::query("UPDATE categorias SET activa = TRUE, updated_at = NOW() WHERE id = $1")
                .bind(id)
                .execute(&state.pg)
                .await?;
            return Ok((
                StatusCode::CREATED,
                Json(json!({ "nombre": nombre_existente })),
            ));
        }
        return Err(AppError::conflict("La categoría ya existe"));
    }

    let nueva: String = sqlx::query_scalar(
        "INSERT INTO categorias (nombre, slug, activa) VALUES ($1, $2, TRUE) RETURNING nombre",
    )
    .bind(&nombre)
    .bind(&slug)
    .fetch_one(&state.pg)
    .await?;
    Ok((StatusCode::CREATED, Json(json!({ "nombre": nueva }))))
}

async fn eliminar_categoria(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(params): Query<NombreQuery>,
) -> ApiResult<StatusCode> {
    let user = require_user(&state, &headers).await?;
    require_roles(&user, &["admin", "editor", "internacional"])?;

    let nombre = params.nombre.trim().to_lowercase();
    let cat_id: Option<i32> =
        sqlx::query_scalar("SELECT id FROM categorias WHERE LOWER(nombre) = LOWER($1) LIMIT 1")
            .bind(&nombre)
            .fetch_optional(&state.pg)
            .await?;
    let Some(cat_id) = cat_id else {
        return Err(AppError::not_found("Categoría no encontrada"));
    };
    let en_uso: Option<i32> =
        sqlx::query_scalar("SELECT id FROM noticias WHERE categoria_id = $1 LIMIT 1")
            .bind(cat_id)
            .fetch_optional(&state.pg)
            .await?;
    if en_uso.is_some() {
        return Err(AppError::conflict(
            "No se puede eliminar: hay noticias usando esta categoría",
        ));
    }
    sqlx::query("DELETE FROM categorias WHERE id = $1")
        .bind(cat_id)
        .execute(&state.pg)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

async fn listar_tags() -> Json<Vec<String>> {
    Json(Vec::new())
}

async fn registrar_vista(
    State(state): State<AppState>,
    Path(noticia_id): Path<i32>,
) -> ApiResult<Json<Value>> {
    sqlx::query("UPDATE noticias SET visitas = COALESCE(visitas, 0) + 1 WHERE id = $1")
        .bind(noticia_id)
        .execute(&state.pg)
        .await?;
    Ok(Json(json!({ "ok": true })))
}

async fn dar_like(
    State(state): State<AppState>,
    Path(noticia_id): Path<i32>,
) -> ApiResult<Json<Value>> {
    let likes: Option<i32> = sqlx::query_scalar(
        "UPDATE noticias SET likes = COALESCE(likes, 0) + 1 WHERE id = $1 RETURNING likes",
    )
    .bind(noticia_id)
    .fetch_optional(&state.pg)
    .await?;
    let Some(likes) = likes else {
        return Err(AppError::not_found("Noticia no encontrada"));
    };
    Ok(Json(json!({
        "likes": likes,
        "mensaje": "Like agregado correctamente",
    })))
}

#[derive(Debug, Deserialize, Default)]
struct NoticiaCrear {
    titulo: String,
    resumen: Option<String>,
    contenido: String,
    fecha: Option<NaiveDate>,
    imagen: Option<String>,
    categoria: Option<String>,
    programa: Option<String>,
    #[serde(default)]
    destacada: bool,
    #[allow(dead_code)]
    autor_info: Option<Value>,
    audio_url: Option<String>,
    audio_titulo: Option<String>,
    permitir_comentarios: Option<bool>,
    permitir_anonimos: Option<bool>,
    articulos_relacionados: Option<Vec<i32>>,
    estado: Option<String>,
    destacado: Option<String>,
}

async fn crear_noticia(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<NoticiaCrear>,
) -> ApiResult<(StatusCode, Json<NoticiaRespuesta>)> {
    let user = require_user(&state, &headers).await?;

    let titulo = payload.titulo.trim().to_string();
    if titulo.is_empty() {
        return Err(AppError::bad_request("El título es obligatorio"));
    }
    if titulo.chars().count() > 300 {
        return Err(AppError::bad_request(
            "El título no puede superar los 300 caracteres",
        ));
    }
    if payload
        .resumen
        .as_deref()
        .map(|s| s.chars().count())
        .unwrap_or(0)
        > 500
    {
        return Err(AppError::bad_request(
            "El resumen no puede superar los 500 caracteres",
        ));
    }
    if payload.contenido.trim().is_empty() {
        return Err(AppError::bad_request("El contenido es obligatorio"));
    }
    if payload.contenido.chars().count() > 200_000 {
        return Err(AppError::bad_request(
            "El contenido es demasiado largo (máximo 200.000 caracteres)",
        ));
    }

    let slug = unique_slug(&state.pg, &slugify(&titulo), None).await?;
    let categoria_id = match payload
        .categoria
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        Some(nombre) => Some(resolve_categoria(&state.pg, nombre).await?),
        None => None,
    };
    let estado_nombre = payload.estado.as_deref().unwrap_or("publicado");
    let estado_id = resolve_estado(&state.pg, estado_nombre).await?;

    let contenido = sanitize_html(&payload.contenido);
    let tiempo_lectura = reading_time(&contenido);
    let imagen = normalize_image_url(payload.imagen)?;
    let fecha = payload.fecha.unwrap_or_else(|| Utc::now().date_naive());
    let permitir_comentarios = payload.permitir_comentarios.unwrap_or(true);
    let permitir_anonimos = payload.permitir_anonimos.unwrap_or(true);
    let relacionados = json!(payload.articulos_relacionados.unwrap_or_default());
    let destacado = payload
        .destacado
        .and_then(|s| if s.trim().is_empty() { None } else { Some(s) });

    let new_id: i32 = sqlx::query_scalar(
        r#"INSERT INTO noticias
           (titulo, slug, resumen, contenido, imagen_principal, audio_url, audio_titulo,
            programa, articulos_relacionados, categoria_id, autor_id, estado_id,
            fecha_publicacion, visitas, likes, shares, tiempo_lectura, destacada,
            permite_comentarios, permite_anonimos, comentarios_moderados, destacado,
            galeria_imagenes, tags)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11, $12,
                   $13, 0, 0, 0, $14, $15, $16, $17, TRUE, $18, '[]'::jsonb, '[]'::jsonb)
           RETURNING id"#,
    )
    .bind(&titulo)
    .bind(&slug)
    .bind(payload.resumen.as_deref())
    .bind(&contenido)
    .bind(&imagen)
    .bind(
        payload
            .audio_url
            .as_deref()
            .filter(|s| !s.trim().is_empty()),
    )
    .bind(
        payload
            .audio_titulo
            .as_deref()
            .filter(|s| !s.trim().is_empty()),
    )
    .bind(payload.programa.as_deref().filter(|s| !s.trim().is_empty()))
    .bind(relacionados)
    .bind(categoria_id)
    .bind(user.id)
    .bind(estado_id)
    .bind(fecha)
    .bind(tiempo_lectura)
    .bind(payload.destacada)
    .bind(permitir_comentarios)
    .bind(permitir_anonimos)
    .bind(destacado)
    .fetch_one(&state.pg)
    .await?;

    let row = fetch_noticia_by_id(&state.pg, new_id)
        .await?
        .ok_or_else(|| AppError::internal("Noticia creada pero no encontrada"))?;

    let cambios = json!({
        "after": {
            "titulo": &row.titulo,
            "slug": &row.slug,
            "resumen": &row.resumen,
        }
    });
    if let Err(err) = sqlx::query(
        "INSERT INTO noticia_historial (noticia_id, usuario_id, accion, cambios) VALUES ($1, $2, 'create', $3)",
    )
    .bind(new_id)
    .bind(user.id)
    .bind(cambios)
    .execute(&state.pg)
    .await
    {
        tracing::warn!(error = %err, "No se pudo guardar historial de creación");
    }

    Ok((StatusCode::CREATED, Json(row.into_respuesta())))
}

#[derive(Debug, Deserialize, Default)]
struct NoticiaActualizar {
    titulo: Option<String>,
    resumen: Option<String>,
    contenido: Option<String>,
    fecha: Option<NaiveDate>,
    imagen: Option<String>,
    categoria: Option<String>,
    programa: Option<String>,
    destacada: Option<bool>,
    autor_id: Option<i32>,
    #[allow(dead_code)]
    autor_info: Option<Value>,
    audio_url: Option<String>,
    audio_titulo: Option<String>,
    permitir_comentarios: Option<bool>,
    permitir_anonimos: Option<bool>,
    articulos_relacionados: Option<Vec<i32>>,
    estado: Option<String>,
    destacado: Option<String>,
}

async fn actualizar_noticia(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(noticia_id): Path<i32>,
    Json(payload): Json<NoticiaActualizar>,
) -> ApiResult<Json<NoticiaRespuesta>> {
    let user = require_user(&state, &headers).await?;
    let existing = fetch_noticia_by_id(&state.pg, noticia_id)
        .await?
        .ok_or_else(|| AppError::not_found("Noticia no encontrada"))?;

    let is_admin = has_role(&user, "admin");
    let is_editor = has_role(&user, "editor");
    if !is_admin && !is_editor && existing.autor_id != Some(user.id) {
        return Err(AppError::forbidden(
            "Permisos insuficientes para editar esta noticia",
        ));
    }

    let before = json!({
        "titulo": &existing.titulo,
        "slug": &existing.slug,
        "resumen": &existing.resumen,
        "contenido": &existing.contenido,
        "imagen_principal": &existing.imagen,
        "categoria": &existing.categoria,
        "destacada": &existing.destacada,
        "destacado": &existing.destacado,
    });

    let mut qb: QueryBuilder<Postgres> =
        QueryBuilder::new("UPDATE noticias SET updated_at = NOW()");

    if let Some(titulo) = payload.titulo.as_deref() {
        let titulo = titulo.trim();
        if !titulo.is_empty() {
            qb.push(", titulo = ").push_bind(titulo.to_string());
            let nuevo_slug = slugify(titulo);
            if nuevo_slug != existing.slug
                && slug_free(&state.pg, &nuevo_slug, Some(noticia_id)).await?
            {
                qb.push(", slug = ").push_bind(nuevo_slug);
            }
        }
    }
    if let Some(resumen) = payload.resumen {
        qb.push(", resumen = ").push_bind(resumen);
    }
    if let Some(contenido) = payload.contenido {
        let limpio = sanitize_html(&contenido);
        let lectura = reading_time(&limpio);
        qb.push(", contenido = ")
            .push_bind(limpio)
            .push(", tiempo_lectura = ")
            .push_bind(lectura);
    }
    if let Some(fecha) = payload.fecha {
        qb.push(", fecha_publicacion = ").push_bind(fecha);
    }
    if let Some(imagen) = payload.imagen {
        let normalized = normalize_image_url(Some(imagen))?;
        qb.push(", imagen_principal = ").push_bind(normalized);
    }
    if let Some(categoria) = payload
        .categoria
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        let cat_id = resolve_categoria(&state.pg, categoria).await?;
        qb.push(", categoria_id = ").push_bind(cat_id);
    }
    if let Some(programa) = payload.programa {
        let valor = if programa.trim().is_empty() {
            None
        } else {
            Some(programa)
        };
        qb.push(", programa = ").push_bind(valor);
    }
    if let Some(destacada) = payload.destacada {
        qb.push(", destacada = ").push_bind(destacada);
    }
    if let Some(audio_url) = payload.audio_url {
        let valor = if audio_url.trim().is_empty() {
            None
        } else {
            Some(audio_url)
        };
        qb.push(", audio_url = ").push_bind(valor);
    }
    if let Some(audio_titulo) = payload.audio_titulo {
        let valor = if audio_titulo.trim().is_empty() {
            None
        } else {
            Some(audio_titulo)
        };
        qb.push(", audio_titulo = ").push_bind(valor);
    }
    if let Some(permitir) = payload.permitir_comentarios {
        qb.push(", permite_comentarios = ").push_bind(permitir);
    }
    if let Some(permitir) = payload.permitir_anonimos {
        qb.push(", permite_anonimos = ").push_bind(permitir);
    }
    if let Some(relacionados) = payload.articulos_relacionados {
        qb.push(", articulos_relacionados = ")
            .push_bind(json!(relacionados));
    }
    if let Some(estado) = payload
        .estado
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        let estado_id = resolve_estado(&state.pg, estado).await?;
        qb.push(", estado_id = ").push_bind(estado_id);
    }
    if let Some(destacado) = payload.destacado {
        let valor = if destacado.trim().is_empty() {
            None
        } else {
            Some(destacado)
        };
        qb.push(", destacado = ").push_bind(valor);
    }
    if let Some(autor_id) = payload.autor_id {
        if is_admin {
            if autor_id > 0 {
                let autor = crate::auth::find_user_by_id(&state.pg, autor_id).await?;
                match autor {
                    Some(u) if u.activo => {
                        qb.push(", autor_id = ").push_bind(autor_id);
                    }
                    _ => return Err(AppError::bad_request("autor_id inválido")),
                }
            } else {
                qb.push(", autor_id = NULL");
            }
        }
    }

    qb.push(" WHERE id = ").push_bind(noticia_id);
    qb.build().execute(&state.pg).await?;

    let row = fetch_noticia_by_id(&state.pg, noticia_id)
        .await?
        .ok_or_else(|| AppError::not_found("Noticia no encontrada"))?;

    let after = json!({
        "titulo": &row.titulo,
        "slug": &row.slug,
        "resumen": &row.resumen,
        "contenido": &row.contenido,
        "imagen_principal": &row.imagen,
        "categoria": &row.categoria,
        "destacada": &row.destacada,
        "destacado": &row.destacado,
    });
    let cambios = json!({ "before": before, "after": after });
    if let Err(err) = sqlx::query(
        "INSERT INTO noticia_historial (noticia_id, usuario_id, accion, cambios) VALUES ($1, $2, 'update', $3)",
    )
    .bind(noticia_id)
    .bind(user.id)
    .bind(cambios)
    .execute(&state.pg)
    .await
    {
        tracing::warn!(error = %err, "No se pudo guardar historial de actualización");
    }

    Ok(Json(row.into_respuesta()))
}

async fn eliminar_noticia(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(noticia_id): Path<i32>,
) -> ApiResult<StatusCode> {
    let user = require_user(&state, &headers).await?;
    let existing = fetch_noticia_by_id(&state.pg, noticia_id)
        .await?
        .ok_or_else(|| AppError::not_found("Noticia no encontrada"))?;

    let is_admin = has_role(&user, "admin");
    let is_editor = has_role(&user, "editor");
    if !is_admin && !is_editor && existing.autor_id != Some(user.id) {
        return Err(AppError::forbidden(
            "Permisos insuficientes para eliminar esta noticia",
        ));
    }

    let mut tx = state.pg.begin().await?;
    sqlx::query("DELETE FROM comentarios WHERE noticia_id = $1 AND padre_id IS NOT NULL")
        .bind(noticia_id)
        .execute(&mut *tx)
        .await?;
    sqlx::query("DELETE FROM comentarios WHERE noticia_id = $1")
        .bind(noticia_id)
        .execute(&mut *tx)
        .await?;
    sqlx::query("DELETE FROM noticia_historial WHERE noticia_id = $1")
        .bind(noticia_id)
        .execute(&mut *tx)
        .await?;
    sqlx::query("DELETE FROM noticias WHERE id = $1")
        .bind(noticia_id)
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;

    Ok(StatusCode::NO_CONTENT)
}

async fn listar_noticias_admin(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> ApiResult<Json<Vec<NoticiaRespuesta>>> {
    let user = require_user(&state, &headers).await?;
    require_roles(&user, &["admin", "editor", "internacional"])?;

    let sql = format!("{NOTICIA_SELECT} ORDER BY n.fecha_publicacion DESC, n.id DESC");
    let rows = sqlx::query_as::<_, NoticiaRow>(&sql)
        .fetch_all(&state.pg)
        .await?;
    Ok(Json(
        rows.into_iter().map(NoticiaRow::into_respuesta).collect(),
    ))
}

async fn obtener_noticia_admin(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(noticia_id): Path<i32>,
) -> ApiResult<Json<NoticiaRespuesta>> {
    let user = require_user(&state, &headers).await?;
    require_roles(&user, &["admin", "editor", "internacional"])?;

    let row = fetch_noticia_by_id(&state.pg, noticia_id)
        .await?
        .ok_or_else(|| AppError::not_found("Noticia no encontrada"))?;
    Ok(Json(row.into_respuesta()))
}

#[derive(Debug, Deserialize, Default)]
struct HistorialQuery {
    limite: Option<i64>,
    offset: Option<i64>,
}

async fn obtener_historial_noticia(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(noticia_id): Path<i32>,
    Query(params): Query<HistorialQuery>,
) -> ApiResult<Json<Vec<Value>>> {
    // Incluye texto de borradores: solo para el panel.
    let user = require_user(&state, &headers).await?;
    require_roles(&user, &["admin", "editor", "internacional"])?;

    let limite = params.limite.unwrap_or(50).clamp(0, 500);
    let offset = params.offset.unwrap_or(0).max(0);

    let rows = sqlx::query(
        r#"SELECT h.id, h.noticia_id, h.usuario_id, u.nombre_usuario AS usuario_nombre,
                  h.accion, h.cambios, h.comentario, h.created_at
           FROM noticia_historial h
           LEFT JOIN usuarios u ON u.id = h.usuario_id
           WHERE h.noticia_id = $1
           ORDER BY h.created_at DESC
           LIMIT $2 OFFSET $3"#,
    )
    .bind(noticia_id)
    .bind(limite)
    .bind(offset)
    .fetch_all(&state.pg)
    .await?;

    let items = rows
        .iter()
        .map(|row| {
            json!({
                "id": row.get::<i32, _>("id"),
                "noticia_id": row.get::<i32, _>("noticia_id"),
                "usuario_id": row.get::<Option<i32>, _>("usuario_id"),
                "usuario_nombre": row.get::<Option<String>, _>("usuario_nombre"),
                "accion": row.get::<String, _>("accion"),
                "cambios": row.get::<Option<Value>, _>("cambios"),
                "comentario": row.get::<Option<String>, _>("comentario"),
                "created_at": row.get::<Option<chrono::DateTime<Utc>>, _>("created_at"),
            })
        })
        .collect();
    Ok(Json(items))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn acepta_url_externa_y_rechaza_esquemas_inseguros() {
        let url = normalize_image_url(Some("https://cdn.ejemplo.com/foto.jpg".into())).unwrap();
        assert_eq!(url.as_deref(), Some("https://cdn.ejemplo.com/foto.jpg"));
        assert!(normalize_image_url(Some("/api/uploads/images/a.jpg".into())).is_ok());
        assert!(normalize_image_url(Some("javascript:alert(1)".into())).is_err());
        assert_eq!(normalize_image_url(Some("   ".into())).unwrap(), None);
    }
}

async fn estadisticas_resumen(State(state): State<AppState>) -> ApiResult<Json<Value>> {
    let total_noticias: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM noticias")
        .fetch_one(&state.pg)
        .await?;
    let destacadas: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM noticias WHERE destacada = TRUE")
            .fetch_one(&state.pg)
            .await?;
    let total_vistas: i64 =
        sqlx::query_scalar("SELECT COALESCE(SUM(COALESCE(visitas, 0)), 0)::bigint FROM noticias")
            .fetch_one(&state.pg)
            .await?;
    let total_likes: i64 =
        sqlx::query_scalar("SELECT COALESCE(SUM(COALESCE(likes, 0)), 0)::bigint FROM noticias")
            .fetch_one(&state.pg)
            .await?;
    let promedio = if total_noticias > 0 {
        ((total_vistas as f64 / total_noticias as f64) * 100.0).round() / 100.0
    } else {
        0.0
    };
    Ok(Json(json!({
        "total_noticias": total_noticias,
        "noticias_destacadas": destacadas,
        "total_vistas": total_vistas,
        "total_likes": total_likes,
        "promedio_vistas": promedio,
    })))
}
