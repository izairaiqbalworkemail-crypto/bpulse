# ADR-0001 · A modular monolith in Go, not microservices

**Status:** accepted

## Context

The platform must serve a customer workspace, a staff studio and a durable
background worker. The team is small. The specification forbids Kubernetes,
Kafka, Elasticsearch and service meshes without measured justification, and
forbids an ORM that hides query behaviour.

The business has three real seams — acquisition, delivery, customer operations
— and two products that must stay independent (Kept for execution, Relay for
acquisition intelligence).

## Decision

One Go module, one deployable API, one deployable worker, one PostgreSQL
database. Domain boundaries are Go packages under `services/platform/internal`,
each with its own responsibility and no cross-imports except through `platform`
and `audit`.

The two products stay separate by HTTP contracts, not by shared tables.

## Consequences

- One deployable means one rollback. That is a feature at this scale.
- Package boundaries are enforced by review and by the import graph, not by a
  network. A future split is possible but must be justified by measurement.
- The worker and the API share the schema but never share a process, so a slow
  email job cannot starve HTTP requests.
- We accept a single database. Multi-tenant isolation comes from RLS and from
  explicit tenant scoping, not from separate databases.
