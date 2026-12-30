# Mission GLOBAL 015 — portfolio integration checkpoint

Date: 30 December 2026. Branch: `mission/015-perkly-portfolio`.
This checkpoint stops after parent-site integration. Perkly backend work,
payments, sponsorships, payouts and deployment were not started.

## What shipped

The existing product registry in `src/content/products.ts` now holds Relay,
Kept, Clipdesk and Perkly. Pages, navigation, search, sitemap, structured data
and the footer read from that registry.

Public routes:

- `/products`
- `/products/relay`
- `/products/kept`
- `/products/clipdesk`
- `/products/perkly`

## Verified destinations on 30 December 2026

| Product | Host | HTTP | Release state used |
| --- | --- | --- | --- |
| Relay | https://relay.bpulse.dev/ | 200 | Generally available |
| Kept | https://kept.bpulse.dev/ | 200 | Early access |
| Clipdesk | https://clipdesk.bpulse.dev/ | 200 | Public beta |
| Perkly | https://perkly.bpulse.dev/ | 200 | Early access |

Perkly `/api/health` returned 503 because the database was unavailable.
`/learn` returned 500. `/earn` returned 404. The Chrome extension is not on
the Web Store. The parent Perkly CTA goes to the live marketing homepage.

## Checks

- `npx tsc --noEmit -p .` passed
- `npx eslint src` passed
- `npx vitest run`: 379 passed, 91 skipped
- Production `next build` passed, including `/products/[slug]`
- SEO metadata, sitemap and schema checks against `next start`: 138 URLs, 0 failures
- Horizontal overflow at 390 px: none on `/`, `/products`, `/products/perkly`, `/products/kept`
- Local production paint, one machine, loopback only: homepage LCP 156 ms, `/products` 80 ms, `/products/perkly` 52 ms, CLS 0. These are not global network results.

Screenshots: `docs/screenshots/mission-015/before/` and `after/`.

## Documents added

- `docs/ENGINEERING-STANDARD.md`
- `docs/PRODUCT-FOUNDATION.md`
- `docs/PERKLY-ROADMAP.md`

## Remaining blockers

- Perkly production database is unavailable, so health and Learn are not ready.
- Perkly canonicals on the product site still need a production-domain check before a wider launch.
- The historically exposed GitHub credential on product remotes must be revoked by the owner. Do not print it. Do not treat this parent-site branch as a credential rotation.
- Payments, live sponsorship and withdrawals stay off.
- This work is not deployed.
