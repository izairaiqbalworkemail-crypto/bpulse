#!/usr/bin/env bash
# Starts the API, the worker and both web dev servers, and stops them together.
#
# Postgres is expected to be running (make db-up) and migrated (make migrate).
set -euo pipefail

cd "$(dirname "$0")/.."

: "${APP_DATABASE_URL:=postgres://bpulse_app@127.0.0.1:55433/bpulse?sslmode=disable}"
: "${SESSION_SECRET:=development-secret-at-least-32-bytes}"
: "${BASE_URL:=http://localhost:5173}"
: "${DEV_INSECURE_MAGIC_LINK:=true}"

export DATABASE_URL="$APP_DATABASE_URL"
export SESSION_SECRET
export BASE_URL
export DEV_INSECURE_MAGIC_LINK

pids=()
cleanup() {
  trap - EXIT INT TERM
  for pid in "${pids[@]:-}"; do
    kill "$pid" 2>/dev/null || true
  done
  wait 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "starting api on :8080"
go run ./services/platform/cmd/api &
pids+=($!)

echo "starting worker"
go run ./services/platform/cmd/worker &
pids+=($!)

echo "starting client on :5173 and studio on :5174"
npm run dev:client &
pids+=($!)
npm run dev:studio &
pids+=($!)

echo
echo "client  http://localhost:5173"
echo "studio  http://localhost:5174"
echo "api     http://localhost:8080"
echo
wait
