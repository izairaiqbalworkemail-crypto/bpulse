# syntax=docker/dockerfile:1

FROM golang:1.27-alpine AS build
WORKDIR /src

# Cache module downloads separately from source.
COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/api ./services/platform/cmd/api \
 && CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/worker ./services/platform/cmd/worker \
 && CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/migrate ./services/platform/cmd/migrate

# ── One-shot migrator ────────────────────────────────────────────────
FROM alpine:3.21 AS migrate
RUN apk add --no-cache ca-certificates
WORKDIR /app
COPY --from=build /out/migrate /app/bin/migrate
COPY database/migrations /app/database/migrations
ENTRYPOINT ["/app/bin/migrate", "-dir", "/app/database/migrations"]

# ── API ──────────────────────────────────────────────────────────────
FROM alpine:3.21 AS api
RUN apk add --no-cache ca-certificates tzdata \
 && addgroup -S app && adduser -S -G app app
WORKDIR /app
COPY --from=build /out/api /app/bin/api
USER app
EXPOSE 8080
ENTRYPOINT ["/app/bin/api"]

# ── Worker ───────────────────────────────────────────────────────────
FROM alpine:3.21 AS worker
RUN apk add --no-cache ca-certificates tzdata \
 && addgroup -S app && adduser -S -G app app
WORKDIR /app
COPY --from=build /out/worker /app/bin/worker
USER app
ENTRYPOINT ["/app/bin/worker"]
