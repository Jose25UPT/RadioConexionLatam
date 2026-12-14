# Radio Conexión Latam

Plataforma web de la emisora **Radio Conexión Latam**: portal editorial público, panel de
gestión de contenidos y aplicación de premios *Fans Choice*.

---

## 1. Arquitectura

| Carpeta | Tecnología | Función | Despliegue |
|---|---|---|---|
| `frontend/` | React 18 + Vite 5 + TypeScript + Tailwind 3 | Portal público + panel de administración (SPA) | Vercel (`www.radioconexionlatam.net.pe`) |
| `backend/backend_fastapi/` | FastAPI + SQLAlchemy + PostgreSQL | API REST: noticias, notas, auth, uploads, timeline, Fans Choice | VPS vía Docker + Caddy (`api.radioconexionlatam.net.pe`) |
| `fans-choice/` | PHP MVC propio + MySQL | Formulario de votación y resultados de premios | Servicio Docker, publicado bajo `/FANS-CHOICE` |
| `bd/init/` | SQL | Esquema + datos iniciales de PostgreSQL (se aplica solo al crear el volumen) | `docker-entrypoint-initdb.d` |
| `caddy/` | Caddy 2.7 | Reverse proxy, TLS automático y cabeceras CORS | Contenedor `radio_caddy` |
| `scripts/` | Python | Utilidades de importación/generación de noticias | Manual |

El frontend consume la API a través de `fetchJson()` (`src/lib/api.ts`): en producción usa
`/api/*`, que Vercel reescribe hacia el backend; en local usa el proxy de Vite.

```
Navegador ──► Vercel (SPA + share-meta) ──► api.radioconexionlatam.net.pe (Caddy)
                                                   ├── /api/*      → FastAPI
                                                   ├── /uploads/*  → FastAPI
                                                   └── /fans-choice → PHP
```

---

## 2. Puesta en marcha (local)

```bash
cp .env.example .env       # rellena credenciales
docker compose -f docker-compose.yml -f docker-compose.local.yml up --build
```

| Servicio | URL |
|---|---|
| Frontend (Vite con HMR) | http://localhost:5173 |
| API + Swagger | http://localhost:8000/docs |
| Fans Choice (PHP) | http://localhost:8080 |
| PostgreSQL | localhost:5432 |
| MySQL (solo local) | localhost:3307 |

El contenedor del frontend monta `./frontend` como volumen: los cambios se reflejan al instante.

### Frontend sin Docker

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173 (proxy /api → localhost:8000)
npm run build      # genera dist/
npm run typecheck  # tsc -b --noEmit
npm run lint
```

---

## 3. Producción

1. **API**: `docker compose up -d db backend fans-choice caddy`. Caddy obtiene el certificado
   TLS de `api.radioconexionlatam.net.pe` (requiere DNS A apuntando al VPS y puertos 80/443 abiertos).
2. **Frontend**: `cd frontend && npm ci && npm run build` y publicar `dist/` en Vercel.
   `vercel.json` reescribe `/api/*` y `/uploads/*` al backend, y sirve metadatos Open Graph
   dinámicos a los bots que comparten enlaces (`api/share-meta.js`).
3. **Base de datos**: el SQL de `bd/init/` solo se ejecuta con el volumen vacío. Para cambios de
   esquema posteriores hay que migrar manualmente (ver *Deuda técnica*).

Variables de entorno documentadas en [`.env.example`](.env.example).

---

## 4. Frontend

### Estructura

```
frontend/src/
├── components/
│   ├── layout/   Header, Footer, AudioPlayer, SocialFloating, ScrollToTop
│   ├── home/     Hero, NewsSection, NotaSidebar, FansChoiceBanner, SocialMedia, DeviceFrame
│   ├── ui/       Button, Chip, LiveDot, Equalizer, SectionHeading, Skeleton, EmptyState
│   ├── AllNewsModern.tsx      Listado público de noticias
│   ├── NewsDetailModern.tsx   Detalle de noticia (SEO, embeds, relacionadas)
│   ├── ModernEditor.tsx       Editor CKEditor 5
│   └── NotFound.tsx
├── pages/        TodasLasNotas, SalonDeLaFama, FansChoiceResultados
├── secure_panel_rva_gestor_2025/   Login, dashboard y gestores (rutas protegidas)
├── lib/          api.ts · format.ts · socials.tsx · text.ts
├── styles/       ckeditor-theme.css
├── types/        Noticia.ts
├── App.tsx       Rutas + shell (Header/Footer/AudioPlayer)
└── index.css     Tokens, utilidades y prosa editorial
```

### Sistema de diseño

- **Paleta**: `ink` (púrpura profundo para cabecera, footer y reproductor, base `#1E0B33`),
  `brand` (fucsia de marca `#D946EF`), `gold` (ámbar de premios `#FBBF24`). Definidos en
  `tailwind.config.js`. Las páginas de contenido usan fondos claros (`amber-50` → `white`) con
  acentos púrpura/fucsia/ámbar.
- **Tipografías**: **Arial** en toda la interfaz y titulares (`font-sans` y `font-display` apuntan al
  stack `Arial, Helvetica Neue, Helvetica, sans-serif`), sin webfonts externas.
- **Utilidades** (`index.css`): `container-page`, `surface`, `btn btn-primary|gold|outline|ghost`,
  `chip`, `field`, `card-hover`, `eyebrow`, `title-display`, `prose-noticia`, `grain`, `glow-brand`.
- **Reglas**: usar las utilidades y tokens en lugar de colores ad-hoc; los textos sobre fondo
  oscuro van en `text-white/xx`; no introducir nuevas familias tipográficas.

### Rutas

| Ruta | Acceso |
|---|---|
| `/` | Público — inicio (hero, destacadas, notas, banner Fans Choice, redes) |
| `/noticias`, `/noticia/:slug` | Público |
| `/notas` | Público — notas de la emisora |
| `/fans-choice-resultados`, `/salon-de-la-fama` | Público |
| `/p/<base64>/login` | Login del panel |
| `/p/<base64>/admin`, `/p/<base64>` | ADMIN / EDITOR |
| `/agregar`, `/categorias`, `/mi-perfil`, `/p/notas`, `/p/timeline` | Rutas protegidas |

### Audio en vivo

`AudioPlayer` usa una instancia global de `HTMLAudioElement` con el stream de AsuraHosting. El
resto de la interfaz inicia la reproducción emitiendo el evento `rc:play` (`lib/socials.tsx`).

---

## 5. API (endpoints principales)

| Prefijo | Contenido |
|---|---|
| `/api/auth` | `login`, `register`, `me` |
| `/api/noticias` | CRUD de noticias, filtros (`categoria`, `destacada`, `es_internacional`, `limite`), `slug/:slug`, `/:id/vista`, categorías |
| `/api/notas` | Notas de la emisora (`/`, `/total`, `/mis-notas`) |
| `/api/admin`, `/api/roles` | Usuarios y roles |
| `/api/uploads` | Subida y servicio de imágenes |
| `/api/timeline` | Eventos y categorías del Salón de la Fama |
| `/api/fanschoice` | Resultados de la votación |

Documentación interactiva en `/docs` (Swagger) cuando el backend está levantado.

---

## 6. Convenciones

- Español para dominio y textos de interfaz; inglés para nombres técnicos.
- Componentes en PascalCase, utilidades en camelCase, rutas de API en plural.
- No commitear `.env`, `node_modules`, `dist` ni uploads (ver `.gitignore`).
- Antes de subir cambios en el frontend: `npm run typecheck && npm run build`.

## 7. Deuda técnica conocida

- Sin tests automatizados (backend ni frontend).
- Sin migraciones versionadas: el esquema vive en `bd/init/init_complete.sql`.
- `bd/init/init_complete.sql` es un volcado único de ~300 KB, difícil de revisar.
- `fans-choice/` incluye ~27 MB de imágenes y PDFs en el repositorio.
- El chunk `editor` (CKEditor) pesa ~1,1 MB; conviene cargarlo solo en rutas de edición.
- Los puertos de PostgreSQL (5432) y FastAPI (8000) se publican al host en producción.
- `CORS_ALLOW_ORIGINS` en `docker-compose.yml` solo incluye el dominio sin `www`.
