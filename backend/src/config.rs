use std::path::PathBuf;

/// Configuración leída de variables de entorno. Los valores por defecto
/// permiten arrancar en local sin duplicar configuración.
#[derive(Clone, Debug)]
pub struct Config {
    pub database_url: Option<String>,
    pub db_host: String,
    pub db_port: u16,
    pub db_user: String,
    pub db_password: String,
    pub db_name: String,
    pub jwt_secret: String,
    pub cors_origins: Vec<String>,
    pub uploads_dir: PathBuf,
    pub port: u16,
    pub auto_create_default_admin: bool,
    pub fc_db_host: String,
    pub fc_db_port: u16,
    pub fc_db_name: String,
    pub fc_db_user: String,
    pub fc_db_password: String,
    pub fc_fecha_corte: String,
}

impl Config {
    pub fn from_env() -> Self {
        dotenvy::dotenv().ok();

        let cors_origins = std::env::var("CORS_ALLOW_ORIGINS")
            .ok()
            .map(|v| {
                v.split(',')
                    .map(|s| s.trim().to_string())
                    .filter(|s| !s.is_empty())
                    .collect::<Vec<_>>()
            })
            .filter(|v| !v.is_empty())
            .unwrap_or_else(|| {
                vec![
                    "http://localhost:5173".to_string(),
                    "http://localhost:3000".to_string(),
                ]
            });

        Self {
            database_url: std::env::var("DATABASE_URL")
                .ok()
                .filter(|v| !v.trim().is_empty()),
            db_host: env_or("DB_HOST", "db"),
            db_port: env_parse("DB_PORT", 5432),
            db_user: env_or("DB_USER", "radio_user"),
            db_password: env_or("DB_PASSWORD", "radio_pass"),
            db_name: env_or("DB_NAME", "radio"),
            jwt_secret: std::env::var("SECRET_KEY")
                .ok()
                .filter(|v| !v.is_empty())
                .or_else(|| std::env::var("JWT_SECRET").ok().filter(|v| !v.is_empty()))
                .unwrap_or_else(|| "change_this_dev_secret".to_string()),
            cors_origins,
            uploads_dir: PathBuf::from(env_or("UPLOADS_DIR", "uploads")),
            port: env_parse("PORT", 8000),
            auto_create_default_admin: env_or("AUTO_CREATE_DEFAULT_ADMIN", "1") == "1",
            fc_db_host: env_or("FC_DB_HOST", "mariadb"),
            fc_db_port: env_parse("FC_DB_PORT", 3306),
            fc_db_name: env_or("FC_DB_NAME", "fanschoice"),
            fc_db_user: env_or("FC_DB_USER", "radiolatam"),
            fc_db_password: env_or("FC_DB_PASSWORD", "radio_pass"),
            fc_fecha_corte: env_or("FC_FECHA_CORTE", "2026-04-30 23:59:59"),
        }
    }
}

fn env_or(key: &str, default: &str) -> String {
    std::env::var(key)
        .ok()
        .filter(|v| !v.is_empty())
        .unwrap_or_else(|| default.to_string())
}

fn env_parse<T: std::str::FromStr>(key: &str, default: T) -> T {
    std::env::var(key)
        .ok()
        .and_then(|v| v.parse::<T>().ok())
        .unwrap_or(default)
}
