use sqlx::mysql::{MySqlConnectOptions, MySqlPoolOptions};
use sqlx::postgres::{PgConnectOptions, PgPoolOptions};
use sqlx::{MySqlPool, PgPool};

use crate::auth::hash_password;
use crate::config::Config;

pub async fn connect_pg(cfg: &Config) -> Result<PgPool, sqlx::Error> {
    let options = match &cfg.database_url {
        Some(url) => url.parse::<PgConnectOptions>()?,
        None => PgConnectOptions::new()
            .host(&cfg.db_host)
            .port(cfg.db_port)
            .username(&cfg.db_user)
            .password(&cfg.db_password)
            .database(&cfg.db_name),
    };
    PgPoolOptions::new()
        .max_connections(10)
        .connect_with(options)
        .await
}

pub fn connect_mysql(cfg: &Config) -> MySqlPool {
    let options = MySqlConnectOptions::new()
        .host(&cfg.fc_db_host)
        .port(cfg.fc_db_port)
        .username(&cfg.fc_db_user)
        .password(&cfg.fc_db_password)
        .database(&cfg.fc_db_name);
    MySqlPoolOptions::new()
        .max_connections(5)
        .connect_lazy_with(options)
}

/// Aplica cambios aditivos e idempotentes para que una base existente
/// (creada con el backend anterior) siga funcionando sin borrar datos.
pub async fn bootstrap(pg: &PgPool, cfg: &Config) -> Result<(), sqlx::Error> {
    let ddl: &[&str] = &[
        // Columnas nuevas que el frontend ya manejaba en sus formularios.
        r#"ALTER TABLE noticias ADD COLUMN IF NOT EXISTS programa TEXT"#,
        r#"ALTER TABLE noticias ADD COLUMN IF NOT EXISTS audio_titulo TEXT"#,
        r#"ALTER TABLE noticias ADD COLUMN IF NOT EXISTS permite_anonimos BOOLEAN DEFAULT TRUE"#,
        r#"ALTER TABLE noticias ADD COLUMN IF NOT EXISTS articulos_relacionados JSONB DEFAULT '[]'::jsonb"#,
        r#"ALTER TABLE noticias ADD COLUMN IF NOT EXISTS tags JSONB DEFAULT '[]'::jsonb"#,
        r#"ALTER TABLE noticias ADD COLUMN IF NOT EXISTS destacado TEXT"#,
        r#"ALTER TABLE noticias ADD COLUMN IF NOT EXISTS imagen_blob BYTEA"#,
        r#"ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS "experiencia_años" INTEGER DEFAULT 0"#,
        // Tablas que el modelo anterior creaba con SQLAlchemy al arrancar.
        r#"CREATE TABLE IF NOT EXISTS noticia_historial (
            id SERIAL PRIMARY KEY,
            noticia_id INTEGER NOT NULL REFERENCES noticias(id) ON DELETE CASCADE,
            usuario_id INTEGER REFERENCES usuarios(id),
            accion VARCHAR(50) NOT NULL,
            cambios JSONB DEFAULT '{}'::jsonb,
            comentario TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW()
        )"#,
        r#"CREATE TABLE IF NOT EXISTS notas (
            id SERIAL PRIMARY KEY,
            contenido VARCHAR(2000) NOT NULL,
            autor_id INTEGER NOT NULL REFERENCES usuarios(id),
            activa BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        )"#,
        r#"CREATE TABLE IF NOT EXISTS timeline_categorias (
            id SERIAL PRIMARY KEY,
            nombre VARCHAR(100) NOT NULL
        )"#,
        r#"CREATE TABLE IF NOT EXISTS timeline_eventos (
            id SERIAL PRIMARY KEY,
            anio INTEGER NOT NULL UNIQUE,
            titulo_evento VARCHAR(200) NOT NULL
        )"#,
        r#"CREATE TABLE IF NOT EXISTS timeline_participantes (
            id SERIAL PRIMARY KEY,
            evento_id INTEGER NOT NULL REFERENCES timeline_eventos(id) ON DELETE CASCADE,
            categoria_id INTEGER NOT NULL REFERENCES timeline_categorias(id),
            nombre VARCHAR(200) NOT NULL,
            periodo_tiempo VARCHAR(100),
            es_ganador BOOLEAN DEFAULT FALSE,
            imagen_url VARCHAR(500)
        )"#,
        r#"CREATE INDEX IF NOT EXISTS ix_noticias_fecha_publicacion ON noticias (fecha_publicacion DESC)"#,
        r#"CREATE INDEX IF NOT EXISTS ix_noticias_destacada ON noticias (destacada)"#,
        r#"CREATE INDEX IF NOT EXISTS ix_notas_activa_created ON notas (activa, created_at DESC)"#,
    ];

    for statement in ddl {
        sqlx::query(statement).execute(pg).await?;
    }

    // Roles base
    let roles = [
        ("admin", "Administrador del sistema", r#"{"all": true}"#),
        (
            "editor",
            "Editor de contenido",
            r#"{"create_articles": true, "edit_articles": true, "publish_articles": true, "delete_articles": false}"#,
        ),
        (
            "internacional",
            "Editor de contenido internacional",
            r#"{"create_articles": true, "edit_articles": true, "publish_articles": true, "delete_articles": false}"#,
        ),
    ];
    for (nombre, descripcion, permisos) in roles {
        sqlx::query(
            r#"INSERT INTO roles (nombre, descripcion, permisos, activo)
               VALUES ($1, $2, $3::jsonb, TRUE)
               ON CONFLICT (nombre) DO NOTHING"#,
        )
        .bind(nombre)
        .bind(descripcion)
        .bind(permisos)
        .execute(pg)
        .await?;
    }

    // Estado base
    sqlx::query(
        r#"INSERT INTO estados_noticia (nombre, descripcion, color_hex, activo)
           VALUES ('publicado', 'Publicado', '#28a745', TRUE)
           ON CONFLICT (nombre) DO NOTHING"#,
    )
    .execute(pg)
    .await?;

    // Categorías base del Salón de la Fama (solo si la tabla está vacía)
    let timeline_cats: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM timeline_categorias")
        .fetch_one(pg)
        .await?;
    if timeline_cats == 0 {
        for nombre in [
            "Mejor Locutor",
            "Programa Revelación",
            "Mejor Entrevista",
            "Elección del Público",
        ] {
            sqlx::query("INSERT INTO timeline_categorias (nombre) VALUES ($1)")
                .bind(nombre)
                .execute(pg)
                .await?;
        }
    }

    if cfg.auto_create_default_admin {
        seed_default_user(
            pg,
            "admin",
            "admin@local",
            "admin",
            "Administrador del Sistema",
            "Administrador Principal",
            "admin",
        )
        .await?;
        seed_default_user(
            pg,
            "editor",
            "editor@local",
            "editor123",
            "Editor de Contenido",
            "Editor",
            "editor",
        )
        .await?;
    }

    Ok(())
}

async fn seed_default_user(
    pg: &PgPool,
    username: &str,
    email: &str,
    password: &str,
    nombre_completo: &str,
    titulo: &str,
    rol_nombre: &str,
) -> Result<(), sqlx::Error> {
    let exists: Option<i32> =
        sqlx::query_scalar("SELECT id FROM usuarios WHERE nombre_usuario = $1")
            .bind(username)
            .fetch_optional(pg)
            .await?;
    if exists.is_some() {
        return Ok(());
    }
    let rol_id: Option<i32> = sqlx::query_scalar("SELECT id FROM roles WHERE nombre = $1")
        .bind(rol_nombre)
        .fetch_optional(pg)
        .await?;
    let Some(rol_id) = rol_id else {
        return Ok(());
    };
    let password_hash = match hash_password(password) {
        Ok(hash) => hash,
        Err(err) => {
            tracing::warn!(error = %err.message, "No se pudo generar hash para usuario por defecto");
            return Ok(());
        }
    };
    let result = sqlx::query(
        r#"INSERT INTO usuarios
           (nombre_usuario, email, password_hash, rol_id, nombre_completo, titulo, activo, verificado)
           VALUES ($1, $2, $3, $4, $5, $6, TRUE, FALSE)
           ON CONFLICT DO NOTHING"#,
    )
    .bind(username)
    .bind(email)
    .bind(password_hash)
    .bind(rol_id)
    .bind(nombre_completo)
    .bind(titulo)
    .execute(pg)
    .await;

    if let Err(err) = result {
        tracing::warn!(error = %err, username, "No se pudo crear usuario por defecto");
    }
    Ok(())
}
