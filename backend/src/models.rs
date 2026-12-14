use std::collections::HashMap;

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sqlx::FromRow;

pub const USER_SELECT: &str = r#"
SELECT u.id, u.nombre_usuario, u.email, u.password_hash, u.rol_id,
       r.nombre AS rol_nombre,
       u.nombre_completo, u.avatar, u.titulo, u.biografia, u.frase_personal,
       u.redes_sociales, u.especialidades, u.logros, u.anime_favoritos,
       u.nivel, u."experiencia_años" AS experiencia_anios, u.articulos_publicados,
       u.seguidores, u.precision_rating, COALESCE(u.activo, true) AS activo,
       COALESCE(u.verificado, false) AS verificado, u.fecha_registro,
       (u.avatar_blob IS NOT NULL) AS tiene_avatar_blob
FROM usuarios u
LEFT JOIN roles r ON r.id = u.rol_id
"#;

pub const NOTICIA_SELECT: &str = r#"
SELECT n.id, n.titulo, n.slug, n.resumen, n.contenido,
       n.fecha_publicacion AS fecha, n.imagen_principal AS imagen,
       n.audio_url, n.audio_titulo, n.programa, n.articulos_relacionados,
       c.nombre AS categoria, n.autor_id,
       COALESCE(n.visitas, 0) AS visitas,
       COALESCE(n.likes, 0) AS likes,
       COALESCE(n.shares, 0) AS compartidos,
       COALESCE(n.tiempo_lectura, 0) AS tiempo_lectura,
       COALESCE(n.destacada, false) AS destacada,
       COALESCE(n.permite_comentarios, true) AS permite_comentarios,
       COALESCE(n.permite_anonimos, true) AS permite_anonimos,
       n.destacado,
       n.created_at AS fecha_creacion, n.updated_at AS fecha_actualizacion,
       e.nombre AS estado_nombre,
       u.nombre_usuario AS autor_username, u.titulo AS autor_titulo,
       u.biografia AS autor_biografia, u.avatar AS autor_avatar,
       u.nivel AS autor_nivel, u."experiencia_años" AS autor_experiencia_anios,
       u.articulos_publicados AS autor_articulos_total,
       u.seguidores AS autor_seguidores, u.precision_rating AS autor_precision,
       u.especialidades AS autor_especialidades, u.logros AS autor_logros,
       u.anime_favoritos AS autor_anime_favoritos,
       u.redes_sociales AS autor_redes_sociales,
       u.frase_personal AS autor_frase,
       r.nombre AS autor_rol_nombre,
       lh.nombre_usuario AS last_edited_by, lh.created_at AS last_edited_at
FROM noticias n
LEFT JOIN categorias c ON c.id = n.categoria_id
LEFT JOIN estados_noticia e ON e.id = n.estado_id
LEFT JOIN usuarios u ON u.id = n.autor_id
LEFT JOIN roles r ON r.id = u.rol_id
LEFT JOIN LATERAL (
    SELECT hu.nombre_usuario, nh.created_at
    FROM noticia_historial nh
    LEFT JOIN usuarios hu ON hu.id = nh.usuario_id
    WHERE nh.noticia_id = n.id
    ORDER BY nh.created_at DESC
    LIMIT 1
) lh ON TRUE
"#;

#[derive(Debug, Clone, FromRow)]
pub struct UserRow {
    pub id: i32,
    pub nombre_usuario: String,
    pub email: String,
    pub password_hash: String,
    pub rol_id: Option<i32>,
    pub rol_nombre: Option<String>,
    pub nombre_completo: Option<String>,
    pub avatar: Option<String>,
    pub titulo: Option<String>,
    pub biografia: Option<String>,
    pub frase_personal: Option<String>,
    pub redes_sociales: Option<Value>,
    pub especialidades: Option<Vec<String>>,
    pub logros: Option<Vec<String>>,
    pub anime_favoritos: Option<Vec<String>>,
    pub nivel: Option<i32>,
    pub experiencia_anios: Option<i32>,
    pub articulos_publicados: Option<i32>,
    pub seguidores: Option<i32>,
    pub precision_rating: Option<i32>,
    pub activo: bool,
    pub verificado: bool,
    pub fecha_registro: Option<DateTime<Utc>>,
    pub tiene_avatar_blob: bool,
}

impl UserRow {
    pub fn avatar_url(&self) -> Option<String> {
        self.avatar.clone().or_else(|| {
            if self.tiene_avatar_blob {
                Some(format!("/api/uploads/blob/usuario/{}", self.id))
            } else {
                None
            }
        })
    }

    pub fn public_json(&self) -> Value {
        json!({
            "id": self.id,
            "nombre_usuario": self.nombre_usuario,
            "email": self.email,
            "rol_id": self.rol_id,
            "rol": self.rol_nombre,
            "nombre_completo": self.nombre_completo,
            "avatar": self.avatar_url(),
            "titulo": self.titulo,
            "biografia": self.biografia,
            "frase_personal": self.frase_personal,
            "redes_sociales": self.redes_sociales.clone().unwrap_or_else(|| json!({})),
            "especialidades": self.especialidades.clone().unwrap_or_default(),
            "logros": self.logros.clone().unwrap_or_default(),
            "anime_favoritos": self.anime_favoritos.clone().unwrap_or_default(),
            "nivel": self.nivel.unwrap_or(1),
            "experiencia_años": self.experiencia_anios.unwrap_or(0),
            "articulos_publicados": self.articulos_publicados.unwrap_or(0),
            "seguidores": self.seguidores.unwrap_or(0),
            "precision_rating": self.precision_rating.unwrap_or(85),
            "activo": self.activo,
            "verificado": self.verificado,
            "fecha_registro": self.fecha_registro,
        })
    }

    pub fn admin_json(&self) -> Value {
        json!({
            "id": self.id,
            "nombre_usuario": self.nombre_usuario,
            "email": self.email,
            "rol": self.rol_nombre,
            "rol_id": self.rol_id,
            "activo": self.activo,
            "avatar": self.avatar_url(),
            "titulo": self.titulo,
            "biografia": self.biografia,
            "frase_personal": self.frase_personal,
            "redes_sociales": self.redes_sociales.clone().unwrap_or_else(|| json!({})),
        })
    }
}

#[derive(Debug, Clone, Serialize)]
pub struct AutorInfo {
    pub nombre: Option<String>,
    pub titulo: Option<String>,
    pub descripcion: Option<String>,
    pub avatar: Option<String>,
    pub nivel: i32,
    #[serde(rename = "experiencia_años")]
    pub experiencia_anios: i32,
    pub articulos_total: i32,
    pub seguidores: i32,
    pub precision: i32,
    pub especialidades: Vec<String>,
    pub logros: Vec<String>,
    pub top_anime: Vec<String>,
    pub redes_sociales: Value,
    pub frase: Option<String>,
}

#[derive(Debug, Clone, FromRow)]
pub struct NoticiaRow {
    pub id: i32,
    pub titulo: String,
    pub slug: String,
    pub resumen: Option<String>,
    pub contenido: String,
    pub fecha: chrono::NaiveDate,
    pub imagen: Option<String>,
    pub audio_url: Option<String>,
    pub audio_titulo: Option<String>,
    pub programa: Option<String>,
    pub articulos_relacionados: Option<Value>,
    pub categoria: Option<String>,
    pub autor_id: Option<i32>,
    pub visitas: i32,
    pub likes: i32,
    pub compartidos: i32,
    pub tiempo_lectura: i32,
    pub destacada: bool,
    pub permite_comentarios: bool,
    pub permite_anonimos: bool,
    pub destacado: Option<String>,
    pub fecha_creacion: Option<DateTime<Utc>>,
    pub fecha_actualizacion: Option<DateTime<Utc>>,
    pub estado_nombre: Option<String>,
    pub autor_username: Option<String>,
    pub autor_titulo: Option<String>,
    pub autor_biografia: Option<String>,
    pub autor_avatar: Option<String>,
    pub autor_nivel: Option<i32>,
    pub autor_experiencia_anios: Option<i32>,
    pub autor_articulos_total: Option<i32>,
    pub autor_seguidores: Option<i32>,
    pub autor_precision: Option<i32>,
    pub autor_especialidades: Option<Vec<String>>,
    pub autor_logros: Option<Vec<String>>,
    pub autor_anime_favoritos: Option<Vec<String>>,
    pub autor_redes_sociales: Option<Value>,
    pub autor_frase: Option<String>,
    pub autor_rol_nombre: Option<String>,
    pub last_edited_by: Option<String>,
    pub last_edited_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Serialize)]
pub struct NoticiaRespuesta {
    pub id: i32,
    pub titulo: String,
    pub slug: String,
    pub resumen: Option<String>,
    pub contenido: String,
    pub fecha: String,
    pub imagen: Option<String>,
    pub categoria: Option<String>,
    pub programa: Option<String>,
    pub vistas: i32,
    pub likes: i32,
    pub comentarios: i32,
    pub compartidos: i32,
    pub destacada: bool,
    pub autor_info: Option<AutorInfo>,
    pub audio_url: Option<String>,
    pub audio_titulo: Option<String>,
    pub permitir_comentarios: bool,
    pub permitir_anonimos: bool,
    pub articulos_relacionados: Vec<i32>,
    pub destacado: Option<String>,
    pub autor_id: Option<i32>,
    pub estado: Option<String>,
    pub fecha_creacion: Option<DateTime<Utc>>,
    pub fecha_actualizacion: Option<DateTime<Utc>>,
    pub last_edited_by: Option<String>,
    pub last_edited_at: Option<DateTime<Utc>>,
    pub tiempo_lectura: i32,
    pub es_internacional: bool,
}

impl NoticiaRow {
    pub fn autor_info(&self) -> Option<AutorInfo> {
        let nombre = self.autor_username.clone()?;
        Some(AutorInfo {
            nombre: Some(nombre),
            titulo: self.autor_titulo.clone(),
            descripcion: self.autor_biografia.clone(),
            avatar: self.autor_avatar.clone(),
            nivel: self.autor_nivel.unwrap_or(1),
            experiencia_anios: self.autor_experiencia_anios.unwrap_or(0),
            articulos_total: self.autor_articulos_total.unwrap_or(0),
            seguidores: self.autor_seguidores.unwrap_or(0),
            precision: self.autor_precision.unwrap_or(85),
            especialidades: self.autor_especialidades.clone().unwrap_or_default(),
            logros: self.autor_logros.clone().unwrap_or_default(),
            top_anime: self.autor_anime_favoritos.clone().unwrap_or_default(),
            redes_sociales: self
                .autor_redes_sociales
                .clone()
                .filter(|v| v.is_object())
                .unwrap_or_else(|| json!({})),
            frase: self.autor_frase.clone(),
        })
    }

    pub fn into_respuesta(self) -> NoticiaRespuesta {
        let autor_info = self.autor_info();
        let articulos_relacionados = self
            .articulos_relacionados
            .as_ref()
            .and_then(|v| v.as_array())
            .map(|arr| {
                arr.iter()
                    .filter_map(|x| x.as_i64().map(|n| n as i32))
                    .collect()
            })
            .unwrap_or_default();

        NoticiaRespuesta {
            id: self.id,
            titulo: self.titulo,
            slug: self.slug,
            resumen: self.resumen,
            contenido: self.contenido,
            fecha: self.fecha.format("%Y-%m-%d").to_string(),
            imagen: self.imagen,
            categoria: self.categoria,
            programa: self.programa,
            vistas: self.visitas,
            likes: self.likes,
            comentarios: 0,
            compartidos: self.compartidos,
            destacada: self.destacada,
            autor_info,
            audio_url: self.audio_url,
            audio_titulo: self.audio_titulo,
            permitir_comentarios: self.permite_comentarios,
            permitir_anonimos: self.permite_anonimos,
            articulos_relacionados,
            destacado: self.destacado,
            autor_id: self.autor_id,
            estado: Some(
                self.estado_nombre
                    .unwrap_or_else(|| "publicado".to_string()),
            ),
            fecha_creacion: self.fecha_creacion,
            fecha_actualizacion: self.fecha_actualizacion,
            last_edited_by: self.last_edited_by,
            last_edited_at: self.last_edited_at,
            tiempo_lectura: self.tiempo_lectura,
            es_internacional: self.autor_rol_nombre.as_deref() == Some("internacional"),
        }
    }
}

#[derive(Debug, Clone, FromRow)]
pub struct NotaRow {
    pub id: i32,
    pub contenido: String,
    pub activa: bool,
    pub autor_id: i32,
    pub autor_nombre: Option<String>,
    pub autor_avatar: Option<String>,
    pub created_at: Option<DateTime<Utc>>,
}

impl NotaRow {
    pub fn into_json(self) -> Value {
        json!({
            "id": self.id,
            "contenido": self.contenido,
            "activa": self.activa,
            "autor_nombre": self.autor_nombre,
            "autor_avatar": self.autor_avatar,
            "autor_id": self.autor_id,
            "created_at": self.created_at,
        })
    }
}

pub const NOTA_SELECT: &str = r#"
SELECT n.id, n.contenido, COALESCE(n.activa, true) AS activa, n.autor_id,
       u.nombre_usuario AS autor_nombre, u.avatar AS autor_avatar, n.created_at
FROM notas n
LEFT JOIN usuarios u ON u.id = n.autor_id
"#;

#[derive(Debug, Clone, Deserialize, Default)]
pub struct UserProfileUpdate {
    pub nombre_completo: Option<String>,
    pub avatar: Option<String>,
    pub titulo: Option<String>,
    pub bio: Option<String>,
    pub frase: Option<String>,
    pub redes_sociales: Option<HashMap<String, String>>,
    pub especialidades: Option<Vec<String>>,
    pub logros: Option<Vec<String>>,
    pub anime_favoritos: Option<Vec<String>>,
}

impl UserProfileUpdate {
    pub fn validate(&self) -> Result<(), String> {
        if let Some(redes) = &self.redes_sociales {
            if redes.len() > 10 {
                return Err("Máximo 10 redes sociales".to_string());
            }
            for (key, val) in redes {
                if key.len() > 30 {
                    return Err(format!("Nombre de red muy largo: {key}"));
                }
                if val.len() > 500 {
                    return Err(format!("URL de red social muy larga: {key}"));
                }
            }
        }
        Ok(())
    }
}
