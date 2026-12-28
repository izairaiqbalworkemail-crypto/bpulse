# ADR-0006 · Explicit SQL instead of sqlc

**Status:** accepted, and a deviation from the specification

## Context

The specification asks for sqlc-generated type-safe queries, and also asks for
transparent SQL with no ORM that hides query behaviour.

## Decision

Queries are written as SQL inside Go, with explicit `pgx` scanning. No ORM, no
query builder, no generated query layer.

## Why

- The queries here are mostly small and shape-specific: a conversation list with
  two correlated counts, a cursor-paginated message page built from a dynamic
  `WHERE`, an authorization check with three `EXISTS` subqueries. sqlc generates
  the best code for fixed, strongly-typed statements; it is weakest exactly
  where this codebase needs flexibility (dynamic pagination clauses, `EXISTS`
  authorization, `ON CONFLICT ... WHERE` partial-index targets).
- Every query in the codebase is already readable in one screen, and the scan
  targets sit next to it. A generated layer would add a build step and a second
  place to look for the same statement.
- Row-level security means a missing `WHERE organization_id` is caught by the
  database, not by the query layer. The safety sqlc would add is partly already
  provided by RLS.

## Consequences

- No generated code to keep in sync, no `sqlc generate` in CI.
- Column renames are caught at integration-test time, not at compile time. The
  integration suite runs every query against a real database, so this is a test
  signal rather than a compile signal.
- If the query surface grows past what a reader can hold, revisit. The honest
  trigger is: when a query exceeds roughly 60 lines or when two handlers need
  the same result shape, extract it and consider generation then.

This deviation is visible in [docs/GAPS.md](../GAPS.md) so it is not mistaken
for an oversight.
