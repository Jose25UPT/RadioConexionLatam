mod auth;
mod config;
mod db;
mod error;
mod models;
mod routes;
mod state;
mod utils;

use std::sync::Arc;
use std::time::Duration;

use axum::extract::DefaultBodyLimit;
use axum::http::{header, HeaderName, HeaderValue, Method};
use axum::routing::get;
use axum::{Json, Router};
use serde_json::json;
use tokio::net::TcpListener;
use tower_http::cors::{AllowHeaders, AllowOrigin, CorsLayer};
use tower_http::trace::TraceLayer;
use tracing_subscriber::EnvFilter;

use crate::config::Config;
use crate::error::AppError;
use crate::state::AppState;

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(EnvFilter::try_from_default_env().unwrap_or_else(|_| "info".into()))
        .init();

    let config = Arc::new(Config::from_env());

    let pg = match db::connect_pg(&config).await {
        Ok(pool) => pool,
        Err(err) => {
            tracing::error!(error = %err, "No se pudo conectar a PostgreSQL");
            std::process::exit(1);
        }
    };

    if let Err(err) = db::bootstrap(&pg, &config).await {
        tracing::error!(error = %err, "Error preparando esquema de PostgreSQL");
        std::process::exit(1);
    }

    if let Err(err) = tokio::fs::create_dir_all(config.uploads_dir.join("images")).await {
        tracing::warn!(error = %err, path = ?config.uploads_dir, "No se pudo crear carpeta de uploads");
    }

    let mysql = Some(db::connect_mysql(&config));
    let state = AppState {
        pg,
        mysql,
        config: config.clone(),
    };

    let app = build_app(state, &config);
    let addr = format!("0.0.0.0:{}", config.port);
    let listener = match TcpListener::bind(&addr).await {
        Ok(listener) => listener,
        Err(err) => {
            tracing::error!(error = %err, %addr, "No se pudo iniciar el servidor");
            std::process::exit(1);
        }
    };
    tracing::info!(%addr, "Radio Conexión Latam API (Rust) lista");

    if let Err(err) = axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await
    {
        tracing::error!(error = %err, "Servidor detenido con error");
    }
}

fn build_app(state: AppState, config: &Config) -> Router {
    let origins: Vec<HeaderValue> = config
        .cors_origins
        .iter()
        .filter_map(|origin| origin.parse::<HeaderValue>().ok())
        .collect();

    let cors = CorsLayer::new()
        .allow_origin(AllowOrigin::list(origins))
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PUT,
            Method::PATCH,
            Method::DELETE,
            Method::OPTIONS,
        ])
        .allow_headers(AllowHeaders::list(vec![
            header::AUTHORIZATION,
            header::CONTENT_TYPE,
            header::ACCEPT,
            HeaderName::from_static("x-requested-with"),
        ]))
        .allow_credentials(true);

    Router::new()
        .route("/", get(root))
        .route("/health", get(health))
        .merge(routes::auth::router())
        .merge(routes::admin::router())
        .merge(routes::noticias::router())
        .merge(routes::notas::router())
        .merge(routes::timeline::router())
        .merge(routes::uploads::router())
        .merge(routes::fanschoice::router())
        .fallback(not_found)
        .layer(DefaultBodyLimit::max(8 * 1024 * 1024))
        .layer(TraceLayer::new_for_http())
        .layer(cors)
        .with_state(state)
}

async fn root() -> Json<serde_json::Value> {
    Json(json!({ "mensaje": "Bienvenido a la API de Radio Conexión Latam" }))
}

async fn health() -> Json<serde_json::Value> {
    Json(json!({ "status": "ok" }))
}

async fn not_found() -> AppError {
    AppError::not_found("Ruta no encontrada")
}

async fn shutdown_signal() {
    let ctrl_c = async {
        let _ = tokio::signal::ctrl_c().await;
    };

    #[cfg(unix)]
    let terminate = async {
        if let Ok(mut signal) =
            tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
        {
            signal.recv().await;
        }
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {},
        _ = terminate => {},
    }

    // Pequeño margen para que las conexiones en curso terminen.
    tokio::time::sleep(Duration::from_millis(100)).await;
}

#[cfg(test)]
mod tests {
    use super::*;
    use sqlx::mysql::MySqlPoolOptions;
    use sqlx::postgres::PgPoolOptions;
    use std::path::PathBuf;

    #[tokio::test]
    async fn construye_router_y_protege_datos_internos() {
        let pg = PgPoolOptions::new()
            .connect_lazy("postgres://user:pass@127.0.0.1:5432/radio")
            .expect("pg lazy");
        let mysql = MySqlPoolOptions::new()
            .connect_lazy("mysql://user:pass@127.0.0.1:3306/fanschoice")
            .expect("mysql lazy");
        let config = Config {
            database_url: None,
            db_host: "127.0.0.1".into(),
            db_port: 5432,
            db_user: "user".into(),
            db_password: "pass".into(),
            db_name: "radio".into(),
            jwt_secret: "test".into(),
            cors_origins: vec!["http://localhost:5173".into()],
            uploads_dir: PathBuf::from("uploads"),
            port: 8000,
            auto_create_default_admin: false,
            fc_db_host: "127.0.0.1".into(),
            fc_db_port: 3306,
            fc_db_name: "fanschoice".into(),
            fc_db_user: "user".into(),
            fc_db_password: "pass".into(),
            fc_fecha_corte: "2026-04-30 23:59:59".into(),
        };
        let state = AppState {
            pg,
            mysql: Some(mysql),
            config: Arc::new(config.clone()),
        };
        let app = build_app(state, &config);

        // Ni los resultados de Fans Choice ni el historial deben ser públicos.
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        tokio::spawn(async move { axum::serve(listener, app).await.unwrap() });
        for path in ["/api/fanschoice/resultados", "/api/noticias/1/historial"] {
            let mut conn = tokio::net::TcpStream::connect(addr).await.unwrap();
            let req = format!("GET {path} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n");
            tokio::io::AsyncWriteExt::write_all(&mut conn, req.as_bytes())
                .await
                .unwrap();
            let mut res = String::new();
            tokio::io::AsyncReadExt::read_to_string(&mut conn, &mut res)
                .await
                .unwrap();
            assert!(res.starts_with("HTTP/1.1 401"), "{path}: {res}");
        }
    }
}
