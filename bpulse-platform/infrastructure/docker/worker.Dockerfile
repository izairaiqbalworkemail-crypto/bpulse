# syntax=docker/dockerfile:1
# The worker shares the API build stage so there is one Go build, not two.
FROM golang:1.27-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/worker ./services/platform/cmd/worker

FROM alpine:3.21
RUN apk add --no-cache ca-certificates tzdata \
 && addgroup -S app && adduser -S -G app app
WORKDIR /app
COPY --from=build /out/worker /app/bin/worker
USER app
ENTRYPOINT ["/app/bin/worker"]
