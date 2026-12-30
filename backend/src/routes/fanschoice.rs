use axum::extract::State;
use axum::http::HeaderMap;
use axum::routing::get;
use axum::{Json, Router};
use chrono::Local;
use serde_json::{json, Value};
use sqlx::mysql::MySqlRow;
use sqlx::Row;

use crate::auth::{require_roles, require_user};
use crate::error::ApiResult;
use crate::state::AppState;

const CATEGORIAS: &[(i32, &str, &[&str])] = &[
    (
        1,
        "Cosplayer",
        &["Milcarastacna", "Arthur", "BrutuS", "Tora 7"],
    ),
    (
        2,
        "Evento viral",
        &[
            "Coches locos",
            "Día del rock tacneño 2025",
            "FestiGAL otaku",
            "Juegos del calamar",
            "Natsukoi III",
        ],
    ),
    (
        3,
        "Tienda favorita",
        &[
            "Asia novedades Tacna",
            "Meraki",
            "TACNA_CELL",
            "Yume Sekai",
            "mijo_store",
        ],
    ),
    (
        4,
        "Creador de contenido",
        &[
            "CONEXIÓN TACNA",
            "DESCONECTADOS",
            "El Tío Moneda",
            "IritaGamer",
            "Somos Tacna",
        ],
    ),
    (
        5,
        "Animador de eventos geek",
        &["Aceitunita", "Kirara Neko Chan", "Lumaru chan", "Pollosor"],
    ),
    (
        6,
        "Banda musical",
        &["Bleseé", "Fuego artificial", "Gato traumado", "Isla nagori"],
    ),
    (
        7,
        "Streamer",
        &[
            "DHAYANA PALMEIRA \"La loba\"",
            "Retr'OS - Tacna",
            "leaosggg",
            "yapecausita",
        ],
    ),
    (
        8,
        "Influencer",
        &[
            "Elmero_Loco",
            "La Nona",
            "Polett",
            "Tocache - Colors",
            "olitacna",
        ],
    ),
    (
        9,
        "Medio informativo geek",
        &[
            "Estudio Geek",
            "LUAN TV",
            "La Hora Friki Oficial",
            "Shinsekai Tacna",
        ],
    ),
    (
        10,
        "Reportero geek",
        &[
            "Alnold Smith Tongo",
            "Bruno Ghersi",
            "Jordan Flores",
            "Luizito Garcia Flores",
        ],
    ),
];

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/api/fanschoice/resultados", get(obtener_resultados))
        .route("/api/fanschoice/resultados/", get(obtener_resultados))
}

fn now_iso() -> String {
    Local::now()
        .naive_local()
        .format("%Y-%m-%dT%H:%M:%S%.6f")
        .to_string()
}

fn col_i64(row: &MySqlRow, name: &str) -> Option<i64> {
    row.try_get::<i64, _>(name)
        .ok()
        .or_else(|| row.try_get::<i32, _>(name).ok().map(|v| v as i64))
        .or_else(|| row.try_get::<u32, _>(name).ok().map(|v| v as i64))
}

/// Resultados retirados del sitio público: solo administradores.
async fn obtener_resultados(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> ApiResult<Json<Value>> {
    let user = require_user(&state, &headers).await?;
    require_roles(&user, &["admin"])?;

    let cutoff = state.config.fc_fecha_corte.clone();
    let generated_at = now_iso();

    let Some(pool) = &state.mysql else {
        return Ok(Json(json!({
            "error": "Base de datos de Fans Choice no configurada",
            "categories": [],
            "cutoff_date": cutoff,
            "total_records": 0,
            "generated_at": generated_at,
        })));
    };

    let rows = sqlx::query(
        r#"SELECT v.votante_id, v.categoria, v.opcion
           FROM votos v
           JOIN votantes vt ON v.votante_id = vt.id
           JOIN logs l ON l.votante_id = v.votante_id
                      AND l.categoria  = v.categoria
                      AND l.opcion     = v.opcion
                      AND l.accion     = 'voto_realizado'
           WHERE l.fecha <= ?
           ORDER BY v.votante_id, v.categoria"#,
    )
    .bind(&cutoff)
    .fetch_all(pool)
    .await;

    let rows = match rows {
        Ok(rows) => rows,
        Err(err) => {
            tracing::error!(error = %err, "Error consultando resultados de Fans Choice");
            return Ok(Json(json!({
                "error": err.to_string(),
                "categories": [],
                "cutoff_date": cutoff,
                "total_records": 0,
                "generated_at": generated_at,
            })));
        }
    };

    let mut counts: Vec<Vec<i64>> = CATEGORIAS
        .iter()
        .map(|(_, _, candidates)| vec![0i64; candidates.len()])
        .collect();

    for row in &rows {
        let Some(cat) = col_i64(row, "categoria") else {
            continue;
        };
        let Some(opcion) = col_i64(row, "opcion") else {
            continue;
        };
        if let Some((idx, (_, _, candidates))) = CATEGORIAS
            .iter()
            .enumerate()
            .find(|(_, (id, _, _))| *id as i64 == cat)
        {
            let opt_idx = opcion - 1;
            if opt_idx >= 0 && (opt_idx as usize) < candidates.len() {
                counts[idx][opt_idx as usize] += 1;
            }
        }
    }

    let categories: Vec<Value> = CATEGORIAS
        .iter()
        .enumerate()
        .map(|(idx, (cat_id, cat_name, candidates))| {
            let cat_counts = &counts[idx];
            let total: i64 = cat_counts.iter().sum();
            let mut ordered: Vec<(&str, i64)> = candidates
                .iter()
                .zip(cat_counts.iter())
                .map(|(name, votes)| (*name, *votes))
                .collect();
            ordered.sort_by(|a, b| b.1.cmp(&a.1));

            let candidate_items: Vec<Value> = ordered
                .iter()
                .enumerate()
                .map(|(pos, (name, votes))| {
                    let percentage = if total > 0 {
                        (((*votes as f64) / (total as f64)) * 1000.0).round() / 10.0
                    } else {
                        0.0
                    };
                    json!({
                        "position": pos + 1,
                        "name": name,
                        "votes": votes,
                        "percentage": percentage,
                        "is_winner": pos == 0,
                    })
                })
                .collect();

            json!({
                "id": cat_id,
                "name": cat_name,
                "total_votes": total,
                "candidates": candidate_items,
            })
        })
        .collect();

    Ok(Json(json!({
        "categories": categories,
        "cutoff_date": cutoff,
        "total_records": rows.len(),
        "generated_at": generated_at,
    })))
}
