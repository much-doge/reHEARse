#!/bin/bash
# Restore the newest hosted database dump from B2 into the local dev1 Postgres.
# Default is a dry run: it downloads and verifies the dump, then stops.
# Usage: scripts/rehearse-dev1-restore-from-b2.sh [--yes] [2026/11/name.dump]
set -euo pipefail
umask 077

REMOTE="mdl-practice-b2:miko-backup/rehearse/db/hosted"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKUPS="$ROOT/backups"
OVERRIDE="${DEV1_OVERRIDE:-$(ls -1 "$ROOT"/.secrets/dev1-showcase-override-*.yaml 2>/dev/null | tail -1)}"
COMPOSE=(docker compose -f "$ROOT/compose.yaml" -f "$OVERRIDE")

APPLY=0
NAME=""
for arg in "$@"; do
  case "$arg" in
    --yes) APPLY=1 ;;
    -*) echo "unknown option: $arg" >&2; exit 2 ;;
    *) NAME="$arg" ;;
  esac
done

[ -f "$OVERRIDE" ] || { echo "missing dev1 compose override: $OVERRIDE" >&2; exit 1; }
mkdir -p "$BACKUPS"

if [ -z "$NAME" ]; then
  NAME=$(rclone lsf -R --files-only "$REMOTE" | grep '\.dump$' | sort | tail -1)
fi
[ -n "$NAME" ] || { echo "no dump found under $REMOTE" >&2; exit 1; }

BASE=$(basename "$NAME")
LOCAL="$BACKUPS/$BASE"
echo "selected: $NAME"
rclone copyto "$REMOTE/$NAME" "$LOCAL"
chmod 600 "$LOCAL"

if rclone copyto "$REMOTE/$NAME.sha256" "$LOCAL.sha256" 2>/dev/null; then
  EXPECTED=$(cut -d' ' -f1 "$LOCAL.sha256")
  ACTUAL=$(sha256sum "$LOCAL" | cut -d' ' -f1)
  [ "$EXPECTED" = "$ACTUAL" ] || { echo "sha256 mismatch: expected $EXPECTED got $ACTUAL" >&2; exit 1; }
  echo "sha256 ok: $ACTUAL"
else
  echo "warning: no remote .sha256 for $NAME; size $(stat -c %s "$LOCAL") bytes"
fi

if [ "$APPLY" -ne 1 ]; then
  echo "dry run complete. Re-run with --yes to replace the dev1 database with this dump."
  exit 0
fi

echo "== safety dump of current dev1 database"
SAFE="dev1-pre-restore-$(date -u +%Y%m%d-%H%M).dump"
docker exec rehearse-db-1 sh -c "PGPASSWORD=\$POSTGRES_PASSWORD pg_dump -U listening -d listening -Fc -f /tmp/$SAFE"
docker cp "rehearse-db-1:/tmp/$SAFE" "$BACKUPS/$SAFE"
docker exec rehearse-db-1 rm -f "/tmp/$SAFE"
chmod 600 "$BACKUPS/$SAFE"
echo "safety dump: $BACKUPS/$SAFE"

echo "== restore $BASE"
"${COMPOSE[@]}" stop app
docker exec rehearse-db-1 psql -U listening -d listening -v ON_ERROR_STOP=1 \
  -c 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;'
docker cp "$LOCAL" rehearse-db-1:/tmp/restore.dump
docker exec rehearse-db-1 pg_restore -U listening -d listening --no-owner --no-privileges /tmp/restore.dump
docker exec rehearse-db-1 rm -f /tmp/restore.dump
"${COMPOSE[@]}" up -d --no-deps app

for i in $(seq 1 20); do
  s=$(docker inspect rehearse-app-1 --format '{{.State.Health.Status}}' 2>/dev/null || echo starting)
  [ "$s" = healthy ] && break
  sleep 3
done
echo "app $s"
docker exec rehearse-db-1 psql -U listening -d listening -tAc \
  "select 'users='||count(*) from app_user; select 'migration='||max(id) from app_migration;"
