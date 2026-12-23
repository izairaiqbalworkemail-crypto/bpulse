# bpulse product review and landing page log

Updated 24 December 2026. Keep this alongside [the current state guide](PULSE_CURRENT_STATE.md) when continuing the product review. The current state guide is authoritative for source facts, credit rules, pricing, portfolio details and existing routes.

## Business and user goal

bpulse is an independent product engineering studio in Lahore. It helps teams get a first product into customers’ hands, repair software that is blocking a release, add AI with permission checks and human fallback, and support software after launch. The published service ladder in `src/content/ladder.ts` is the source for names, scope and prices.

The home page should help a prospective client answer four things quickly: does bpulse understand the problem, can I inspect relevant work, what is the smallest sensible way to start, and what happens after I enquire? The owner specifically wants client pain up front, no hero portraits, a useful project graph, clear links into the work and enough interaction to encourage exploration.

## Existing application review

The wider route inventory is recorded in the current state guide. It covers the home page, team directory and profiles, work and project pages, capabilities and missions, products, pricing and start flows, enquiries, legal and policy pages, sample workspaces, private routes and supporting pages.

An initial browser sweep captured 114 unique routes at desktop and mobile sizes (228 route/viewport captures). It reported 206 successful 200/206 responses and 22 expected unauthenticated/private-route 404 responses. That sweep found no broken images, failed requests or horizontal page overflow. Its route manifest and baseline captures are in `/private/tmp/bp012/site-review/`; the full-site captures predate the latest home-page revision. The existing committed landing captures under `docs/screenshots/landing/` show an earlier iteration.

The public catalogue has 29 project pages and 10 public profiles. The page and graph distinguish confirmed contributions from related studies. Do not infer delivery, individual credit, availability, asset rights or publication permission from a project name, URL, graph match or study. The source notes in `PULSE_CURRENT_STATE.md` contain the evidence limits and artwork cautions.

## Landing page design log

### Owner feedback and direction

- The first hero revision received 2/10 and was described as AI-generated or a fake product UI.
- A later full-bleed treatment was called much cheaper; the owner asked to bring back the earlier clean card direction and improve it without losing it.
- The following card-based revision was rated 3/10. That rating applies to the version before the current edits in this log.
- Preserve the Cloud, Graphite and Pulse Blue palette and the existing card foundation. Avoid fake interfaces, stock-style visual metaphors, repeated grids of identical cards and unverified client claims.

### Current seven-section home page

1. **Hero** — compact goal selector, problem-specific headline, direct enquiry and study links, a goal-matched engineering study card and the 29-project shelf.
2. **Capabilities graph** — the existing interactive map of business goals, expertise, people and project evidence, framed in a clear card.
3. **Work** — a selectable set of engineering studies with project links and an illustrative workflow.
4. **Ways to begin** — published prices and scopes, with the free written review featured beside three scoped options.
5. **Process** — five stages from review through handover, with an inspectable sample; returned to the light visual system.
6. **People** — searchable profiles and their linked work, after the buyer has seen project proof and ways to engage.
7. **Enquiry** — contextual project goal and capability, a two-step review request, and the detailed brief option.

### Latest implementation

- Replaced the hero’s generated 3D rail image with the authored project illustration used by the study catalogue. The card links to the selected study and carries its real question, answer, project name and industry. It has no portrait or simulated interface. The previously generated file remains at `public/illustrations/landing/engineering-route-hero.png` as an unused concept.
- Restored a compact segmented goal selector. New product, existing product and AI integration each update the headline, study card, work list, graph and enquiry context.
- Kept the project shelf and all project links. The capabilities graph implementation remains in place; only its surrounding heading and card framing changed.
- Made the free written review the visually featured starting option. Session, Check and First Slice remain visible with their published descriptions and prices.
- Returned the process section from a full dark band to the light card-based system.
- Existing work, profile search, contextual enquiry and process interactions remain available.

### Current screenshots

Fresh full-page screenshots of all three home goals at 1440px and 390px are stored in [`docs/screenshots/landing/review-2026-12-24/`](screenshots/landing/review-2026-12-24/):

- [New product · desktop](screenshots/landing/review-2026-12-24/home-new-product-desktop.png) · [mobile](screenshots/landing/review-2026-12-24/home-new-product-mobile.png)
- [Existing product · desktop](screenshots/landing/review-2026-12-24/home-existing-desktop.png) · [mobile](screenshots/landing/review-2026-12-24/home-existing-mobile.png)
- [AI integration · desktop](screenshots/landing/review-2026-12-24/home-ai-desktop.png) · [mobile](screenshots/landing/review-2026-12-24/home-ai-mobile.png)

## Verification performed

Manual Playwright review against the already-running local server at `http://localhost:3210` confirmed:

- Goal selection changes the URL, headline, graph selection, study and enquiry prompt.
- Graph project shuffling works; the work study selector, people search, process stages, mobile menu and enquiry second step respond.
- The 390px mobile page has no horizontal overflow (`scrollWidth` 390).
- The hydration review logged no page errors or hydration mismatch. It showed the existing development-only React DevTools and reduced-motion notices and an unused Studio CSS preload notice.

No automated test suite or production build was run for this landing iteration.

## Work still pending

- Get the owner’s rating of the latest hero and landing revision. The 3/10 rating above is for the previous revision.
- Continue the requested page-by-page visual redesign. This turn improves the home page only; the rest of the routes were captured and status-checked in the initial sweep, but have not been redesigned in this pass.
- Use the route inventory and screenshots to prioritize `/work` and its study pages, `/team` and profiles, `/missions` and discipline pages, `/pricing` and `/start`, products, direct enquiries, then supporting and policy pages.
- Confirm publication rights and evidence for client names, artwork, roles and claims before external release. The local browser review does not establish any of those rights.

When resuming, keep the existing public data and interactive flows intact, start from the current home screenshots, and update this log with the next page’s decisions and remaining work.
