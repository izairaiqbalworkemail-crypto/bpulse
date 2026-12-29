#!/usr/bin/env bash
# Dump the local platform database and restore it into a disposable database.
# Never truncates or replaces bpulse_platform.
set -euo pipefail
# Prefer the server's own major version when Homebrew has both 14 and 17.
if [[ -x /opt/homebrew/opt/postgresql@17/bin/pg_dump ]]; then
  PATH="/opt/homebrew/opt/postgresql@17/bin:$PATH"
fi

SRC_DB="${SRC_DB:-bpulse_platform}"
VERIFY_DB="${VERIFY_DB:-bpulse_backup_verify}"
HOST="${PGHOST:-127.0.0.1}"
PORT="${PGPORT:-5432}"
DUMP="${DUMP:-/tmp/bpulse-platform-backup-$(date +%Y%m%d-%H%M%S).dump}"

if [[ "$SRC_DB" == "$VERIFY_DB" ]]; then
  echo "refusing to restore over the source database" >&2
  exit 1
fi

echo "dumping $SRC_DB to $DUMP"
pg_dump -h "$HOST" -p "$PORT" -U bpulse_migrator -Fc -d "$SRC_DB" -f "$DUMP"

# Creating a database needs a role with CREATEDB. The migrator owns objects
# but is not allowed to create databases on this machine.
psql -h "$HOST" -p "$PORT" -d postgres -v ON_ERROR_STOP=1 <<SQL
SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$VERIFY_DB' AND pid <> pg_backend_pid();
DROP DATABASE IF EXISTS $VERIFY_DB;
CREATE DATABASE $VERIFY_DB OWNER bpulse_migrator;
SQL

pg_restore -h "$HOST" -p "$PORT" -U bpulse_migrator -d "$VERIFY_DB" --no-owner --role=bpulse_migrator "$DUMP"

compare() {
  local table="$1"
  local a b
  a=$(psql -h "$HOST" -p "$PORT" -U bpulse_migrator -d "$SRC_DB" -Atc "SELECT count(*) FROM $table")
  b=$(psql -h "$HOST" -p "$PORT" -U bpulse_migrator -d "$VERIFY_DB" -Atc "SELECT count(*) FROM $table")
  if [[ "$a" != "$b" ]]; then
    echo "MISMATCH $table source=$a restore=$b" >&2
    exit 1
  fi
  echo "ok $table $a"
}

for table in users organizations projects messages documents deliverables notifications workspace_events; do
  compare "$table"
done

psql -h "$HOST" -p "$PORT" -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE $VERIFY_DB;"
echo "backup verified and disposable database dropped"
echo "dump kept at $DUMP"
