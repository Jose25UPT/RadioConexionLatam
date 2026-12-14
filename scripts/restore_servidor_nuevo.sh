#!/usr/bin/env bash
# Ejecutar en el servidor NUEVO (192.227.150.53), desde la raíz del repo, después de crear .env:
#   bash scripts/restore_servidor_nuevo.sh /ruta/de/backup
set -euo pipefail

INPUT_DIR="${1:?Uso: bash scripts/restore_servidor_nuevo.sh /ruta/de/backup}"
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_DIR"

for f in .env "$INPUT_DIR/postgres.dump" "$INPUT_DIR/mariadb.sql"; do
  if [ ! -f "$f" ]; then
    echo "Falta el archivo: $f"
    exit 1
  fi
done

wait_healthy() {
  local name="$1"
  local i status
  for i in $(seq 1 60); do
    status="$(docker inspect -f '{{.State.Health.Status}}' "$name" 2>/dev/null || echo starting)"
    if [ "$status" = "healthy" ]; then
      return 0
    fi
    sleep 2
  done
  echo "El contenedor $name no llegó a estado healthy."
  docker logs --tail 40 "$name" || true
  exit 1
}

echo "Levantando bases de datos..."
docker compose up -d db mariadb
wait_healthy radio_postgres
wait_healthy radio_mariadb

echo "Restaurando PostgreSQL..."
docker exec -u postgres radio_postgres sh -ec '
  export PGPASSWORD="${POSTGRES_PASSWORD:-}"
  psql -U "$POSTGRES_USER" -d postgres -v ON_ERROR_STOP=1 \
    -c "DROP DATABASE IF EXISTS \"$POSTGRES_DB\" WITH (FORCE);"
  psql -U "$POSTGRES_USER" -d postgres -v ON_ERROR_STOP=1 \
    -c "CREATE DATABASE \"$POSTGRES_DB\" OWNER \"$POSTGRES_USER\";"
'
docker exec -u postgres -i radio_postgres sh -ec '
  export PGPASSWORD="${POSTGRES_PASSWORD:-}"
  pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --no-privileges
' < "$INPUT_DIR/postgres.dump"

echo "Restaurando MariaDB..."
docker exec -i radio_mariadb sh -ec '
  if [ -n "${MARIADB_DATABASE:-}" ]; then
    DB="$MARIADB_DATABASE"
    PW="${MARIADB_ROOT_PASSWORD:-${MYSQL_ROOT_PASSWORD:-}}"
  else
    DB="${MYSQL_DATABASE:-fanschoice}"
    PW="${MYSQL_ROOT_PASSWORD:-}"
  fi
  if [ -n "$PW" ]; then
    exec mariadb -uroot -p"$PW" "$DB"
  else
    exec mariadb -uroot "$DB"
  fi
' < "$INPUT_DIR/mariadb.sql"

if [ -f "$INPUT_DIR/uploads.tar.gz" ]; then
  echo "Restaurando uploads..."
  mkdir -p backend
  # El tar del servidor viejo contiene la carpeta "uploads/".
  tar xzf "$INPUT_DIR/uploads.tar.gz" -C backend
fi

mkdir -p backend/uploads/images

echo "Levantando backend, fans-choice y caddy..."
docker compose up -d --build backend fans-choice caddy
docker compose ps
