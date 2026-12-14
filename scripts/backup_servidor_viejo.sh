#!/usr/bin/env bash
# Ejecutar en el servidor VIEJO (racknerd-6d5014c), desde la raíz del repo:
#   bash scripts/backup_servidor_viejo.sh [/ruta/de/salida]
set -euo pipefail

OUT_DIR="${1:-/root/radio-migration-$(date +%Y%m%d-%H%M%S)}"
mkdir -p "$OUT_DIR"
chmod 700 "$OUT_DIR"

echo "[1/3] Respaldo de PostgreSQL (radio_postgres)..."
docker exec -u postgres radio_postgres sh -ec '
  export PGPASSWORD="${POSTGRES_PASSWORD:-}"
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner
' > "$OUT_DIR/postgres.dump"

echo "[2/3] Respaldo de MariaDB (radio_mariadb)..."
docker exec radio_mariadb sh -ec '
  if [ -n "${MARIADB_DATABASE:-}" ]; then
    DB="$MARIADB_DATABASE"
    PW="${MARIADB_ROOT_PASSWORD:-${MYSQL_ROOT_PASSWORD:-}}"
  else
    DB="${MYSQL_DATABASE:-fanschoice}"
    PW="${MYSQL_ROOT_PASSWORD:-}"
  fi
  if [ -n "$PW" ]; then
    mariadb-dump -uroot -p"$PW" --single-transaction --routines --triggers --events "$DB"
  else
    mariadb-dump -uroot --single-transaction --routines --triggers --events "$DB"
  fi
' > "$OUT_DIR/mariadb.sql"

echo "[3/3] Uploads y referencias de configuración..."
if [ -d backend/backend_fastapi/app/uploads ]; then
  # Estructura del backend viejo (FastAPI).
  tar czf "$OUT_DIR/uploads.tar.gz" -C backend/backend_fastapi/app uploads
elif [ -d backend/uploads ]; then
  # Estructura del backend nuevo (Rust).
  tar czf "$OUT_DIR/uploads.tar.gz" -C backend uploads
fi

# Solo nombres de usuario/base (sin contraseñas) para armar el .env del servidor nuevo.
docker inspect radio_postgres --format '{{range .Config.Env}}{{println .}}{{end}}' \
  | grep -E '^POSTGRES_(USER|DB)=' > "$OUT_DIR/postgres.env" || true
docker inspect radio_mariadb --format '{{range .Config.Env}}{{println .}}{{end}}' \
  | grep -E '^(MARIADB|MYSQL)_(DATABASE|USER)=' > "$OUT_DIR/mariadb.env" || true

echo
echo "Respaldo listo en: $OUT_DIR"
ls -lh "$OUT_DIR"
echo
echo "Siguiente paso: copiar la carpeta y tu .env real al servidor nuevo (192.227.150.53)."
