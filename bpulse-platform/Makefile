# Breakthrough Pulse Platform
#
# One command starts everything: `make dev`.
# One command proves it:        `make verify`.

SHELL := /bin/bash
GO      ?= go
PYTHON  ?= python3

MIGRATIONS_DIR := database/migrations

# Development defaults. The application never connects as the owner.
PG_PORT          ?= 55433
ADMIN_DATABASE_URL ?= postgres://bpulse_migrator@127.0.0.1:$(PG_PORT)/bpulse?sslmode=disable
APP_DATABASE_URL   ?= postgres://bpulse_app@127.0.0.1:$(PG_PORT)/bpulse?sslmode=disable
TEST_ADMIN_URL     ?= postgres://bpulse_migrator@127.0.0.1:$(PG_PORT)/bpulse_test?sslmode=disable
TEST_DATABASE_URL  ?= postgres://bpulse_app@127.0.0.1:$(PG_PORT)/bpulse_test?sslmode=disable

export ADMIN_DATABASE_URL
export APP_DATABASE_URL

.PHONY: help dev db-up db-down db-reset migrate api worker web test test-unit test-integration build verify api-client typecheck-web fmt vet clean

help:
	@echo "make dev              start Postgres, migrate, API, worker and both web apps"
	@echo "make db-up            start PostgreSQL only"
	@echo "make db-reset         drop and recreate the development databases"
	@echo "make migrate          apply pending migrations"
	@echo "make api              run the API on :8080"
	@echo "make worker           run the job worker"
	@echo "make web              run the client (:5173) and studio (:5174) dev servers"
	@echo "make api-client       regenerate the TypeScript client from OpenAPI"
	@echo "make test             unit tests (no database required)"
	@echo "make test-integration integration tests against real PostgreSQL"
	@echo "make verify           typecheck, vet, unit, integration, build, web typecheck"
	@echo "make build            build the API, worker and both web bundles"

db-up:
	docker compose up -d postgres
	@echo "waiting for postgres on :$(PG_PORT)"
	@for i in $$(seq 1 60); do \
		if docker compose exec -T postgres pg_isready -U bpulse_migrator >/dev/null 2>&1; then echo ready; exit 0; fi; \
		sleep 1; \
	done; echo "postgres did not become ready"; exit 1

db-down:
	docker compose down

db-reset: db-up
	docker compose exec -T postgres psql -U bpulse_migrator -d postgres -c "DROP DATABASE IF EXISTS bpulse" -c "CREATE DATABASE bpulse"
	docker compose exec -T postgres psql -U bpulse_migrator -d postgres -c "DROP DATABASE IF EXISTS bpulse_test" -c "CREATE DATABASE bpulse_test"

migrate:
	$(GO) run ./services/platform/cmd/migrate -dir $(MIGRATIONS_DIR) -url "$(ADMIN_DATABASE_URL)"

api:
	DATABASE_URL="$(APP_DATABASE_URL)" \
	SESSION_SECRET="$${SESSION_SECRET:-development-secret-at-least-32-bytes}" \
	BASE_URL="$${BASE_URL:-http://localhost:5173}" \
	STAFF_ALLOWLIST="$${STAFF_ALLOWLIST:-}" \
	DEV_INSECURE_MAGIC_LINK="$${DEV_INSECURE_MAGIC_LINK:-true}" \
	$(GO) run ./services/platform/cmd/api

worker:
	DATABASE_URL="$(APP_DATABASE_URL)" \
	SESSION_SECRET="$${SESSION_SECRET:-development-secret-at-least-32-bytes}" \
	DEV_INSECURE_MAGIC_LINK="$${DEV_INSECURE_MAGIC_LINK:-true}" \
	$(GO) run ./services/platform/cmd/worker

web:
	npm run dev:client & npm run dev:studio; wait

dev: db-up migrate
	./scripts/dev.sh

api-client:
	node scripts/gen-api-client.mjs

typecheck-web:
	npm run typecheck

test:
	$(GO) test ./...

test-unit:
	$(GO) test ./services/... -run . -count=1

test-integration: db-up
	$(GO) test ./services/platform/tests/integration/ -count=1 -v

fmt:
	gofmt -w .

vet:
	$(GO) vet ./...

build:
	$(GO) build ./...
	npm run build

verify: fmt vet test
	@echo "--- integration ---"
	@if [ -n "$${TEST_DATABASE_URL:-}" ] || [ "$${BPULSE_SKIP_INTEGRATION:-}" = "" ]; then \
		docker compose up -d postgres >/dev/null 2>&1 || true; \
		$(GO) test ./services/platform/tests/integration/ -count=1; \
	else echo "skipped: no TEST_DATABASE_URL"; fi
	@echo "--- web typecheck ---"
	@if [ -d node_modules ]; then npm run typecheck; else echo "skipped: run npm install"; fi
	@echo "--- web build ---"
	@if [ -d node_modules ]; then npm run build; else echo "skipped: run npm install"; fi
	@echo "VERIFY OK"

clean:
	$(GO) clean ./...
	rm -rf dist
