#!/bin/bash
# Copia de seguridad diaria de Rutinario en el mini PC (cron, 5:00).
# Volcado de Postgres + tar.gz de backend/uploads (fotos subidas) en el disco local y copia
# en el pendrive de /mnt/backups; se guardan 14 días. Resultado (y fallos) en backup.log,
# que vigila monitoring/backup-watch.sh (repo dev-standards). La copia a la nube (restic →
# Backblaze B2) se hace después, desde dev-standards, sobre lo que haya en el pendrive.
set -euo pipefail

APP=rutinario
DATE=$(date +%Y%m%d_%H%M%S)
APP_DIR=/home/wander/apps/$APP
LOCAL_DIR="$APP_DIR/backend/backups"
USB_DIR=/mnt/backups/$APP
LOG="$APP_DIR/backup.log"
RETENTION_DAYS=14
COMPOSE="docker-compose -f $APP_DIR/docker-compose.yml -f $APP_DIR/docker-compose.prod.yml"

fail() {
  echo "$(date "+%F %T"): ERROR - $1" >> "$LOG"
}
trap 'fail "Fallo inesperado en la línea $LINENO"' ERR

mkdir -p "$LOCAL_DIR"
DUMP="$LOCAL_DIR/${APP}_prod_${DATE}.dump"
UPLOADS="$LOCAL_DIR/${APP}_uploads_${DATE}.tar.gz"
$COMPOSE exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' > "$DUMP"

# Un volcado vacío o ilegible no cuenta como copia.
if [ ! -s "$DUMP" ] || ! $COMPOSE exec -T db pg_restore --list < "$DUMP" > /dev/null 2>&1; then
  fail "El volcado está vacío o no se puede leer"
  exit 1
fi

tar -czf "$UPLOADS" -C "$APP_DIR/backend" uploads

if mountpoint -q /mnt/backups; then
  mkdir -p "$USB_DIR"
  cp "$DUMP" "$UPLOADS" "$USB_DIR/"
  find "$USB_DIR" -name "${APP}_*" -mtime +$RETENTION_DAYS -delete
else
  fail "El pendrive de /mnt/backups no está montado: la copia solo está en el disco del mini PC"
fi

find "$LOCAL_DIR" -name "${APP}_*" -mtime +$RETENTION_DAYS -delete
echo "$(date "+%F %T"): copia completada (${DATE}, BBDD $(du -h "$DUMP" | cut -f1), uploads $(du -h "$UPLOADS" | cut -f1))" >> "$LOG"
