# Radio Conexión Latam

Plataforma web de la emisora **Radio Conexión Latam**: portal editorial público, panel de
gestión de contenidos y aplicación de premios *Fans Choice*.

---

## 1. Arquitectura

| Carpeta | Tecnología | Función | Despliegue |
|---|---|---|---|
| `frontend/` | React 18 + Vite 5 + TypeScript + Tailwind 3 | Portal público + panel de administración (SPA) | Vercel (`www.radioconexionlatam.net.pe`) |
| `backend/` | **Rust** (Axum + SQLx + Tokio) | API REST: noticias, notas, auth, uploads, timeline, Fans Choice | Docker + Caddy (`api.radioconexionlatam.net.pe`) |
| `fans-choice/` | PHP MVC propio + MariaDB | Formulario de votación y resultados de premios | Servicio Docker, publicado bajo `/FANS-CHOICE` |
| `bd/init/` | SQL | Esquema + datos iniciales de PostgreSQL (se aplica solo al crear el volumen) | `docker-entrypoint-initdb.d` |
| `caddy/` | Caddy 2.7 | Reverse proxy, TLS automático | Contenedor `radio_caddy` |
| `scripts/` | Bash | Respaldo/restauración entre servidores | Manual |

El backend Rust mantiene la misma API REST y el mismo esquema PostgreSQL que usaba
FastAPI, por lo que puede levantarse sobre la base de datos existente sin borrar datos.
Al arrancar aplica solo cambios aditivos e idempotentes: columnas nuevas (`programa`,
`audio_titulo`, `permite_anonimos`, `articulos_relacionados`) y tablas faltantes
(`notas`, `timeline_*`).

```
Navegador ──► Vercel (SPA + share-meta) ──► api.radioconexionlatam.net.pe (Caddy)
                                               ├── /api/*      ──► backend (Rust)
                                               ├── /uploads/*  ──► backend (archivos)
                                               └── /fans-choice ──► fans-choice (PHP)
```

---

## 2. Backend Rust (`backend/`)

```
backend/
├── Cargo.toml / Cargo.lock
├── Dockerfile
├── .dockerignore
├── src/
│   ├── main.rs          arranque, router, CORS, logging
│   ├── config.rs        variables de entorno
│   ├── state.rs         AppState (PostgreSQL + MariaDB)
│   ├── db.rs            conexiones y bootstrap de esquema
│   ├── auth.rs          JWT, bcrypt, perfiles y permisos
│   ├── models.rs        filas y respuestas de la API
│   ├── error.rs         errores JSON { "detail": "..." }
│   ├── utils.rs         slugs, sanitización HTML, tiempo de lectura
│   └── routes/
│       ├── auth.rs
│       ├── admin.rs
│       ├── noticias.rs
│       ├── notas.rs
│       ├── timeline.rs
│       ├── uploads.rs
│       └── fanschoice.rs
└── uploads/             volumen persistente de imágenes
    └── images/
```

### Imágenes y uploads

- Las imágenes subidas se guardan en **`backend/uploads/images/<uuid>.jpg`** en el host
  (dentro del contenedor: `/app/uploads/images`). En Docker se monta el volumen
  `./backend/uploads:/app/uploads`, así que **sobreviven a reconstrucciones**.
- Se redimensionan a un máximo de 1600 px de ancho y se optimizan a JPEG calidad 85.
- Límites: 5 MB para imágenes de noticias/timeline y 2 MB para avatares.
- Se sirven en `/api/uploads/images/<archivo>` y `/uploads/images/<archivo>`.
- Las imágenes históricas guardadas como blob en PostgreSQL siguen disponibles en
  `/api/uploads/blob/noticia/{id}` y `/api/uploads/blob/usuario/{id}`.
- En noticias y timeline se puede **subir un archivo o pegar una URL externa**
  (`https://...`); las rutas internas (`/api/uploads/...`, `/uploads/...`) también se aceptan.
- El editor CKEditor permite subir imágenes directamente al cuerpo de la noticia.

### API principal

| Prefijo | Contenido |
|---|---|
| `/api/auth` | `login`, `register`, `me`, `usuarios`, `me/profile` |
| `/api/noticias` | CRUD, filtros (`categoria`, `destacada`, `es_internacional`, `autor_id`, `buscar`, `limite`, `offset`), `slug/:slug`, `/:id/vista`, `/:id/like`, categorías, historial, estadísticas |
| `/api/notas` | Notas de la emisora (`/`, `/total`, `/mis-notas`) |
| `/api/admin` | Usuarios, roles y métricas |
| `/api/uploads` | Subida, servicio y borrado de imágenes; blobs históricos |
| `/api/timeline` | Eventos, participantes y categorías del Salón de la Fama |
| `/api/fanschoice` | Resultados de la votación desde MariaDB (solo administradores) |

Documentación interactiva: no se incluye Swagger/OpenAPI; los endpoints siguen el contrato
anterior. `GET /health` responde `{"status":"ok"}`.

---

## 3. Puesta en marcha (local)

```bash
cp .env.example .env       # rellena credenciales
docker compose -f docker-compose.yml -f docker-compose.local.yml up --build
```

| Servicio | URL |
|---|---|
| Frontend (Vite con HMR) | http://localhost:5173 |
| API Rust | http://localhost:8000 |
| Fans Choice (PHP) | http://localhost:8080 |
| PostgreSQL | localhost:5432 |
| MariaDB | localhost:3307 |

### Backend Rust sin Docker

```bash
cd backend
cargo run            # necesita PostgreSQL/MariaDB y variables de entorno
cargo test           # pruebas unitarias (slug, sanitización, router)
cargo build --release
```

### Frontend sin Docker

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173 (proxy /api -> localhost:8000)
npm run build
npm run typecheck
npm run lint
```

---

## 4. Producción

El compose de producción levanta todo lo del VPS en una sola red: PostgreSQL (`db`),
MariaDB (`mariadb`), backend Rust, Fans Choice y Caddy. Las bases de datos y el backend
no publican puertos al host; solo Caddy expone 80/443. El frontend sigue en Vercel.

1. **DNS**: apuntar `api.radioconexionlatam.net.pe` al VPS (`192.227.150.53`) y abrir 80/443.
2. **Arranque**: copiar `.env` (y `backend/uploads/` si ya hay imágenes) y ejecutar
   `docker compose up -d --build`.
3. **Frontend**: `cd frontend && npm ci && npm run build` y publicar `dist/` en Vercel.
   `vercel.json` reescribe `/api/*`, `/uploads/*` y `/FANS-CHOICE` al backend.
4. **Uploads**: las imágenes quedan en `./backend/uploads/images` del host. Para respaldarlas,
   copiar esa carpeta o incluirla en el backup.

### Migración de bases de datos al servidor nuevo

```bash
# 1. En el servidor viejo (racknerd-6d5014c), desde la raíz del repo:
bash scripts/backup_servidor_viejo.sh /root/radio-migration

# 2. Copiar el backup y el .env real al servidor nuevo:
#    scp -r root@SERVIDOR_VIEJO:/root/radio-migration root@192.227.150.53:/root/
#    scp root@SERVIDOR_VIEJO:/ruta/al/repo/.env root@192.227.150.53:/opt/radioconexionlatam/.env

# 3. En el servidor nuevo (192.227.150.53), desde la raíz del repo:
bash scripts/restore_servidor_nuevo.sh /root/radio-migration
```

El `.env` del servidor nuevo debe tener los mismos usuarios, nombres de base y contraseñas
que usaban los contenedores viejos (más `FC_DB_ROOT_PASSWORD`). El script reemplaza el
contenido de ambas bases con los dumps; no ejecutarlo sobre una base con datos que se
quieran conservar. El backup incluye `uploads.tar.gz` y el script lo extrae en
`backend/uploads/`.

---

## 5. Frontend

### Sistema de diseño

- **Paleta**: `ink` (púrpura profundo `#1E0B33`), `brand` (fucsia `#D946EF`), `gold`
  (ámbar `#FBBF24`). Definidos en `tailwind.config.js`.
- **Tipografía**: **Arial** en toda la interfaz y titulares (`font-sans` y `font-display`),
  sin webfonts externas.
- **Utilidades** (`index.css`): `container-page`, `btn`, `chip`, `field`, `field-light`,
  `prose-noticia`, `grain`, etc.

### Rutas

| Ruta | Acceso |
|---|---|
| `/` | Público — inicio (hero, biblioteca, análisis, guías, noticias, boletín, redes) |
| `/noticias`, `/noticia/:slug` | Público |
| `/notas` | Público — notas de la emisora |
| `/salon-de-la-fama` | Público |
| `/p/<base64>/login` | Login del panel |
| `/p/<base64>/admin`, `/p/<base64>` | ADMIN / EDITOR |
| `/agregar`, `/categorias`, `/mi-perfil`, `/p/notas`, `/p/timeline` | Rutas protegidas |

### Audio en vivo

`AudioPlayer` usa una instancia global de `HTMLAudioElement` con el stream de AsuraHosting.
El resto de la interfaz inicia la reproducción emitiendo el evento `rc:play`.

---

## 6. Convenciones y deuda técnica

- Español para dominio y textos de interfaz; inglés para nombres técnicos.
- No commitear `.env`, `node_modules`, `dist`, `backend/target` ni `backend/uploads/images/*`.
- Antes de subir cambios: `cd backend && cargo test` y
  `cd frontend && npm run typecheck && npm run build`.
- `bd/init/init_complete.sql` es un volcado único grande; los cambios posteriores se aplican
  de forma aditiva en `backend/src/db.rs` (no hay migraciones versionadas).
- Sin tests de integración con bases de datos reales (solo pruebas unitarias del backend).
- El chunk `editor` (CKEditor) pesa ~1,1 MB; solo se descarga en las rutas de edición del panel.
- `fans-choice/` incluye ~27 MB de imágenes y PDFs en el repositorio.
