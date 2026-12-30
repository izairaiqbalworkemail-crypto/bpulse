# Reusable product foundation

Status: proposal, 30 December 2026. This mission documents the foundation. It
does not create a central runtime that every product must call, and it does not
extract a new internal framework.

Products adopt templates and pinned package versions on their own schedule. A
shared package change does not force every product to update at once.

## Intended shape

```
bpulse-product-kit/
  templates/
    fullstack-saas/
    go-platform/
    browser-extension/
  packages/
    design-primitives/
    validation/
    observability/
    security-utilities/
    testing/
    release-tooling/
  docs/
    engineering-standards/
    architecture-decisions/
    security/
    performance/
    product-launch/
  scripts/
```

Do not create `bpulse-product-kit` until a second product needs the same proven
piece. Until then, copy a template by hand and pin any extracted package.

## What already exists

| Capability | Where it already lives | Extract now? |
| --- | --- | --- |
| Product registry, SEO, sitemap, JSON-LD | `bpulse2` `src/content/products.ts`, `src/lib/seo.ts`, `src/lib/JsonLd.tsx` | No. Parent-site concern. |
| Public design tokens and marketing CSS | `bpulse2` landing and engage styles | No. Parent brand, not a product UI kit. |
| Workspace UI primitives | `bpulse-platform/packages/ui` | Later, and only generic pieces. |
| Rate limiting | `bpulse2` `src/lib/rate-limit.ts` with Upstash | Candidate after a second Next.js product needs the same helper. |
| Env and intake validation | `bpulse2` Zod usage in intake | Candidate: a small Zod helper, not the enquiry domain. |
| Health and ops endpoints | `bpulse-platform` health/readiness/ops | Candidate pattern for Go platforms. |
| Ledger, ads, pairing | Perkly `packages/core`, `packages/contracts` | Never. Product domain. |
| Perkly design tokens and UI | Perkly `packages/design-tokens`, `packages/ui` | Not yet. Keep them inside Perkly until a second product needs the same generic pieces. |
| Auth secrets and customer records | each product | Never. |

## Extraction rules

Extract only a generic implementation that has already shipped in at least one
product and is free of customer data, auth secrets, financial rules and
product-specific domain logic.

Cover, when extraction is justified:

- environment configuration
- design primitives and accessible UI
- validation
- structured logging
- error contracts
- rate limiting
- feature flags
- health checks
- security headers
- migration conventions
- CI
- browser testing
- performance benchmarking
- release evidence
- deployment documentation

## Adoption

1. Choose the template that matches the workload in `docs/ENGINEERING-STANDARD.md`.
2. Copy it into the product repository.
3. Pin any shared package version.
4. Record the stack decision in that product's docs.
5. Keep the product's database and credentials inside that product.

## Launch checklist

- Canonical product record and assets added to the parent registry.
- Public destination verified, or the parent page kept as the only CTA.
- Release state matches the live product.
- Screenshots are real captures, labelled with the capture date.
- Sitemap, metadata and structured data updated.
- Privacy copy matches actual permissions and data flows.
- Payments and live commercial flags stay off unless separately approved.
- Performance budget measured and recorded.
- No secret in the remote URL, commit, or report.
