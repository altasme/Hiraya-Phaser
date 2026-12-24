#!/bin/sh
# Backup and restore of the PERSISTENT game database (PostgreSQL) to the R2 bucket (private; nothing under backups/ is ever served by the Worker, which only serves <build id>/ folders).
#   sh deploy/cloudflare/backup.sh dump            -> pg_dump (custom format, compressed) of $DATABASE_URL -> R2 backups/<utc timestamp>.dump (and a local copy in $BACKUP_DIR)
#   sh deploy/cloudflare/backup.sh restore <file>  -> restores a local dump file into $RESTORE_URL (an EMPTY database you created; never the live one while the server runs)
#   sh deploy/cloudflare/backup.sh fetch <name>    -> downloads backups/<name> from R2 into $BACKUP_DIR
# Needs: pg_dump/pg_restore, DATABASE_URL (dump) or RESTORE_URL (restore), CLOUDFLARE_ACCOUNT_ID for R2; token from the network proxy or CLOUDFLARE_API_TOKEN. Run `dump` from cron/loop (see docs/CLOUDFLARE_PLAYTEST.md).
set -eu
BACKUP_DIR="${BACKUP_DIR:-./backups}"; BUCKET="${BUCKET:-hiraya-vs1-assets}"; mkdir -p "$BACKUP_DIR"
W="${WRANGLER:-npx --yes wrangler@4}"; export CLOUDFLARE_API_TOKEN="${CLOUDFLARE_API_TOKEN:-proxy-injected}"
case "${1:-}" in
  dump)
    : "${DATABASE_URL:?}"; N=$(date -u +%Y%m%dT%H%M%SZ).dump
    pg_dump --format=custom --compress=6 --no-owner --dbname="$DATABASE_URL" --file="$BACKUP_DIR/$N"
    if [ -n "${CLOUDFLARE_ACCOUNT_ID:-}" ]; then $W r2 object put "$BUCKET/backups/$N" --file "$BACKUP_DIR/$N" --content-type application/octet-stream --remote >/dev/null && echo "uploaded backups/$N"; else echo "CLOUDFLARE_ACCOUNT_ID not set: local copy only"; fi
    echo "$BACKUP_DIR/$N ($(wc -c < "$BACKUP_DIR/$N") bytes)" ;;
  fetch) : "${CLOUDFLARE_ACCOUNT_ID:?}"; $W r2 object get "$BUCKET/backups/$2" --file "$BACKUP_DIR/$2" --remote && echo "$BACKUP_DIR/$2" ;;
  restore) : "${RESTORE_URL:?}"; pg_restore --no-owner --exit-on-error --dbname="$RESTORE_URL" "$2" && echo "restored $2" ;;
  *) echo "usage: backup.sh dump | fetch <name> | restore <file>" >&2; exit 2 ;;
esac
