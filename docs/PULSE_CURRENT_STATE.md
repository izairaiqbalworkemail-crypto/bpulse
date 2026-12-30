# bpulse — current state

Updated 30 Dec 2026. The newest section supersedes historical notes below.

## Mission 015 · Product portfolio integration checkpoint

The parent site now presents four company products from `src/content/products.ts`:
Relay, Kept, Clipdesk and Perkly. Public pages: `/products` and
`/products/[slug]`. Perkly's parent page is `/products/perkly`. External Perkly
CTA: `https://perkly.bpulse.dev/`, verified 200 on 30 December 2026. Perkly
remains early access. Production health reported the database unavailable.
Payments, sponsorships and payouts stay off. Nothing from this mission was
deployed. Record: `docs/MISSION-015.md`.

## P003 · Production certification pending

Local candidate `0238cd39324c75ba9c011811ea6dd0a1a5ed7b63` descends from `faa9833` with all 11 checkpoints preserved. See the [release record](../bpulse-platform/docs/P003.md), [four-role recording](../bpulse-platform/docs/evidence/p003/local-four-roles.mp4) and [performance report](../bpulse-platform/docs/P003-PERFORMANCE.md). The local checks cover two API processes, actual local MinIO and ClamAV, mail-catcher continuity, a Kept test server, permissions and recovery. Hosted staging, live Resend, approved providers and authorized customer migration remain open. Legacy Next.js stays authoritative. No cutover or new paid service.

---

## P002 · Product Room local verification

Start with the [mission report](../bpulse-platform/docs/P002.md), [operating guide](../bpulse-platform/docs/P002-FOUNDER.md) and [recording](../bpulse-platform/docs/evidence/p002/local-journey.mp4). Mission 014 was preserved at 881d59f. Product Room code through e5103e0 includes migrations 0024–0030, organization grants, assignment and revocation, onboarding, version review, contextual decisions, handbook, Inbox and mail preferences. Only disposable databases were migrated for this work. No production action or new service was authorized.

Go tests and vet, typecheck and production builds passed. Browser evidence includes three engines and six widths. The synthetic PG17 migration and restore passed. Staging, external mail, customer snapshot reconciliation and high-concurrency performance remain open. Legacy Next.js stays authoritative. See P002 for the complete parity and blocker lists.

---

## 0k. Mission 014 locally measured, not ready for customers (29 Dec 2026)

Mission 014 stopped adding features. The working tree on
`mission/014-release-certification` sits on commit
`6fd50526ba999e2a02fdade34210e468e4ceb81b` with uncommitted certification
work. Live schema has 23 platform migrations, through
`0023_visit_boundary_and_notice_prefs.sql`. Live data still has five
projects. Nothing was deployed or cut over.

Ordinary reads no longer write the visit clock. The client records a visit
with `POST /api/v1/workspace/visit`. In-app notification preferences are
enforced. Kept and Relay are wired and stay disabled without credentials
and, for Relay, without an agreed production contract. ClamAV and MinIO
were exercised on this machine. The isolated rehearsal passed at 23
migrations.

Direct API warm-read p95 at 10 concurrent users is about 4–23 ms, except
message history at 52.4 ms. At 100 users the dashboard p95 is 154 ms.
The 50 ms target is not met above about 10 concurrent users. The limiting
resource is connection acquisition against a 25-connection pool and
Postgres `max_connections=100`. Full record: `docs/MISSION-014.md`.

The legacy Next.js application remains live and authoritative until a
separate cutover decision.

## 0j. Mission 013 locally verified, not cut over (29 Dec 2026)

The platform on `mission/011-platform-2` now has durable workspace SSE,
client uploads, an S3 adapter, notification preferences, shared rate
limiting, request ids, OpenTelemetry hooks, health/readiness/ops endpoints,
and a Gate 4 ownership record plus an isolated migration rehearsal.
The work is on `mission/011-platform-2`. Live schema has 22 platform
migrations, through `0022_attachment_and_event_scope.sql`. Nothing has
been deployed or cut over.

Local stack left running: API `:8081`, client `:5175`, studio `:5176`,
Homebrew PostgreSQL 17 on `:5432`, database `bpulse_platform`. Sign in
through the real screens; the development mail catcher fills the token.

Local browser evidence: a studio delivery appeared on the client in 520 ms,
and a client change request appeared on the studio queue in 180 ms.
Meridian could not see Northwind projects. A revoked member now gets 404,
not 500. EICAR stayed quarantined. Production still requires ClamAV and
non-local storage.

A later pass closed gaps the first Mission 013 record left open. A
conversation participant can open a clean attachment. Workspace hints for
another project or conversation are not delivered to a client who cannot
open that record. Message email honors the `message.created` preference.
Uploads can be cancelled, and earlier clean versions are listed. Enquiries,
messages and uploads use the shared rate limiter. In production, `/opsz`
requires a staff session.

Warm-read p95 on this laptop, two repeats, zero errors: about 20–29 ms at
10 users, 246–278 ms at 100, 930–1228 ms at 500. The original 100 and 500
targets are unmet. Full record: `docs/MISSION-013.md`,
`bpulse-platform/docs/GAPS.md`,
`bpulse-platform/docs/BENCHMARK-MISSION-013.md`.

The legacy Next.js application remains live and authoritative until a
separate cutover decision.

## 0i. Platform Gate 3 complete (29 Dec 2026, second session)

Same mission, continued. Gate 3 is now whole: documents (private storage
abstraction, scan-gated downloads, EICAR/ClamAV worker job, explicit
publication, quarantine with re-scan), handover (items per area, derived
completion, credential-text refusal, stakeholder-only idempotent
confirmation, closed record), knowledge authoring (drafts, revisions,
withdrawal, client preview, studio Knowledge view), delivery notifications
(in-app rows + outbox events in the business transaction, type-routed relay,
generic email job with send-time re-authorization), a cross-project review
queue on the studio Delivery view, the Project Journal (structured entries,
weekly grouping, Today deep-link into the exact pending review), and a ⌘K
command palette in both apps. Migration `0018`; new packages
`internal/{storage,documents,handover,notify}`; tests in `gate3_test.go`;
cross-browser (Chromium/Firefox/WebKit), axe and keyboard-only checks in
`tests/e2e/verification.spec.ts`. Measured: ~2,300 req/s at 500 concurrent
users with zero errors (CPU-bound, single process); LCP 136 ms; CLS fixed
0.33 → 0.0025 (Today now holds a skeleton until the overview exists);
contrast tokens darkened to pass 4.5:1 (`--ink-faint` was 2.6:1). Evidence:
`bpulse-platform/docs/screenshots/gate3-complete/`. Remaining honest gaps:
`bpulse-platform/docs/GAPS.md`.

## 0h. Platform Gate 3: delivery and decisions (29 Dec 2026)

The 2.0 platform (`bpulse-platform/`, separate from this Next.js app) now has
the deliverable lifecycle: migration `0017_delivery_decisions.sql`,
`internal/delivery`, six API endpoints, and panels in both React apps.
A deliverable holds immutable submitted versions; a client stakeholder
approves or requests changes on an exact version (stale version → 409,
repeat approval → idempotent, unique partial index enforces one approval
per version). Decisions are a client-visible permanent record. The client
Today screen spotlights "a delivery is waiting for your review" from the
real `open_reviews` count. Integration tests: `delivery_test.go`.
Docker Postgres was dead on this machine, so the dev stack runs on the
Homebrew PostgreSQL 17 at :5432, databases `bpulse_platform` and
`bpulse_platform_test` (roles `bpulse_migrator`/`bpulse_app`); API :8081,
client :5175, studio :5176. Vite proxy target is overridable with
`BPULSE_API_TARGET`. Record: `bpulse-platform/docs/GAPS.md`, screenshots in
`bpulse-platform/docs/screenshots/gate3/`. Legacy app untouched.

## 0f. Client workspace is durable (28 Dec 2026)
Mission 003 replaced the live Kept call in `/workspace` with a local projection.
A client page load never calls Kept: it reads `client_project_view`, which holds
only an approved status string and an approved representative slug. Synchronization
is durable work in `client_sync_queue` — idempotent enqueue, bounded retries with
backoff, a version guard against out-of-order writes, and a scheduled
reconciliation (`/api/cron/sync`, gated by `CRON_SECRET`). The workspace
separates business status from sync health: a Kept outage keeps the last
confirmed status and shows a quiet freshness note. The admin Sync desk reports
failed reconciliations and can re-arm them. Migration `0010` is additive
(`client_project_view`, `client_sync_queue`, `workspace_clients.display_name`).
Full record: `docs/MISSION-003.md`.

The workspace is now a **portal application**, not a single page: `/workspace`
(status-first overview), `/workspace/requests` (list with All/Open/Closed),
`/workspace/requests/[id]` (issue-style request view), `/workspace/account`.
Code: `src/app/workspace/`, `src/components/workspace/` (AppNav, Icon,
RequestsList, ActivityFeed, Engineer, Letters, ReplyAction, StatusPill).
Sidebar on desktop, mobile bar + floating action. Reuses the `--bp-*` system.

## 0g. Two-way client conversations (28 Dec 2026)

Each request now has a persistent conversation. `client_replies` (migration
`0012`) is the single message store for both directions — `sender_type` is
`studio` or `client`, `read_at` is when the other side read it, and `subject` is
nullable for client messages. `client_conversations` holds the per-request
`open`/`resolved` state; unread counts are derived, never stored. The request
detail page is the conversation home (thread + composer); the staff inbox is
`/admin/conversations` with Awaiting studio / Awaiting client / Unread /
Resolved filters, mark read, resolve and reopen. Client messages are stored
before the staff email is attempted, and the staff email never includes the
message body. Full record: `docs/MISSION-004.md`.

## 0. GA4 measurement (27 Dec 2026)

Public pages load the dedicated Google Analytics 4 property
`G-72T5S875V7` through `NEXT_PUBLIC_GA_MEASUREMENT_ID`. The retired id
`G-2JPRENKQGL` is refused. Umami still records `PAGE` with the path only;
GA4 does not copy Umami events. GA4 sends `page_view`, `generate_lead`
(key event, first successful enquiry claim), `project_request`,
`tool_complete`, `product_click` and `contact_click`. Consent Mode denies
advertising storage. Analytics storage stays denied until the visitor
chooses Allow analytics, and can be withdrawn. The card heading is
"Your visit. Your choice." with Only essential / Allow analytics.
`page_location` and GA collect `dl`/`dr` values are stored without the
query string. Google Ads stays unloaded unless both
`NEXT_PUBLIC_GOOGLE_TAG_ID` and `NEXT_PUBLIC_GOOGLE_ADS_LABEL` are set.
Public pages load Umami, not PostHog.

## 0d. SEO check (27 Dec 2026)

The GitHub SEO crawl starts `next start` with placeholder delivery env vars.
`/start` keeps one document `<h1>` on the current question. The noscript
fallback title is a heading for readers without JavaScript and is not a second
`<h1>`. After the crawl the script kills the production server process group so
CI can finish.

## 0e. Production certification (27 Dec 2026)

Live host `https://www.bpulse.dev` is merge `895ec28` from pull request 18.
Intake that writes Postgres can succeed while Resend still refuses
`notify.bpulse.dev`. `/read` and match email stay closed until that domain is
verified, and their public 503 bodies no longer include the vendor payload.
The certification record is `docs/PRODUCTION_CERTIFICATION.md`.

## 0c. Thank-you receipt and intake email (26 Dec 2026)

`/thank-you` is a studio receipt: it looks up the submission id, shows the
reference, and says whether a visitor confirmation left. `/api/contact` now
emails the studio and the sender. Production email still fails until Resend
verifies `notify.bpulse.dev`; DNS already has the DKIM and send records. The
API key is send-only, so verification is an owner action in the Resend
dashboard. Do not claim an email was sent unless `visitorNotified` is true.

## 0a. Mission 006 — entity authority (26 Dec 2026)

Merged and deployed. Production host `https://www.bpulse.dev`. Canonical
registry: `src/content/entities.ts` and `docs/growth/ENTITY-REGISTRY.md`.
Search baseline: `docs/growth/QUERY-REGISTRY.csv` and `docs/seo/MISSION-006.md`.
Do not invent rankings, portraits, employment or unverified `sameAs` URLs.
`worksFor` is founder-only.

## 0b. Mission 010 — site rebuilt on the new homepage (24 Dec 2026)

**Homepage, launch version (26 Dec 2026).** `/` renders `src/components/pulse/landing7/` (`Landing.tsx`); this supersedes the `landing2` row in the table below and is the version intended for public launch.
Sections in order: centred hero (free-read form, clinic app on a mist panel with three review comments on leader lines), three situations, the scope document, the technology map (`TechMap.tsx`, data from `landing6/b/data.ts`), six project covers, the capability graph (`pulse/Explorer.tsx`), founder and eleven people, prices (opens with the "What are you building?" picker, `Start.tsx`, data from `landing6/data.ts`), ink close with the form.
Palette on this page is brand only: Pulse Blue, deep blue, mist, cloud, white, graphite, coral as the one warm accent; no green or mint, no gradients. Screenshots: `docs/screenshots/landing-best/final/`.

Read this section first; where it conflicts with sections 3 and 4 below, this section is current. Nothing is committed. Earlier abandoned work from the same day is in `git stash` ("mission-010 work in progress") and is not needed.

**Owner direction.** Few words, rich components: data shown as tiles, covers, portraits, tickets, rails and coded diagrams, never rows of text. The owner rejected a dense version ("bombarded with data", 5.5/10) and a stripped one ("very basic, boring"). The approved reference is the homepage. Palette, type and logo in section 1 still hold.

| Area | Routes | Code |
|---|---|---|
| Homepage | `/` | `components/pulse/landing2/` |
| Header, footer, search | all | `primitives/Masthead.tsx`, `Footer.tsx`, `pulse/nav/`, `app/pulse-nav.css`, `app/search-index.json/` |
| Work | `/work`, `/work/[slug]` | `pulse/work2/` |
| Services | `/missions`, `/missions/[slug]` (capability ids new; mission slugs keep the old rendering) | `pulse/caps2/` |
| People | `/team` (simplified 26 Dec 2026: one need row, people cards, everyone grid, close), `/team/[slug]` incl. profile guide chat | `/team`: `pulse/team4/PeoplePage.tsx`, `Finder.tsx`, `people.module.css`; profiles: `pulse/people2/` |
| Direct enquiry | `/direct` (same page as `/team`, `variant="direct"`), `/direct/[slug]` | `pulse/team4/PeoplePage.tsx`; `pulse/direct5/` (`Desk.tsx` carries the form logic of `components/direct/DirectDesk.tsx` unchanged) |
| Company and intake | `/about`, `/start` | `pulse/about2/`, `pulse/start2/` |
| Pricing | `/pricing`, `/check` | `pulse/pricing2/` |
| Engagements and company | `/read`, `/session`, `/first-slice`, `/second-chair`, `/how-it-works`, `/contact`, `/products` | `pulse/engage2/` (imports `pricing2` parts) |
| Discovery | `/industries`, `/industries/[slug]`, `/technologies`, `/technologies/[slug]` | `pulse/discover/` |
| Pulse Brief | `/brief/[token]`, `/studio/briefs` | `app/pulse-brief.css`, `lib/briefs/token.ts` (`briefIssues`) |

Not redesigned: `/standard`, `/careers`, `/security`, `/legal*`, `/notices`, `/lab`, `/match`, `/demo*`, workspace routes. Unused old components and the `/preview` routes were deleted (54 files); what remains in `pulse/work`, `people`, `caps` and `engage` is still imported. Agents must follow `.claude/skills/ui-guard/SKILL.md`.

**Content model.**
- `src/content/knowledge.ts` is the canonical public model: six industries, technologies drawn from project records and from each specialist's own `stack`, `creditsFor`, derived `stats`, the search index and `validateKnowledge()`. A technology has a page with 3+ projects, 2+ specialists, or one of each. Counts on pages come from here.
- `src/content/launch-offer.ts`: owner-approved 30% launch offer on every paid engagement. Dates `2026-12-24` to `2027-01-24` are placeholders; the owner must set the real launch date. Offer prices are computed from `ladder.ts` (`offerPrice`, `offerText`) and disappear when the offer ends. The old "We do not discount" sentence in `ladder.ts` was reworded with the owner's approval.
- `src/content/seo-copy.ts` and `docs/SEO-PLAN.md`: keyword-to-page map and per-route titles, descriptions, h1s and FAQs. Wired into the redesigned routes. `robots.ts` blocks `/preview`, `/api` and token routes; `sitemap.ts` has dates and priorities.
- `src/content/products.ts` and the `relay` and `clipdesk` records in `projects.ts` were rewritten from the live product sites (relay.bpulse.dev, clipdesk.bpulse.dev) on 24 Dec 2026: Relay is live with a free plan, Clipdesk is an open-source early beta. `/products` shows real captures from `public/products/` in `engage2/stage.tsx`; recapture them when the product sites change.
- `src/content/discover.ts`: editorial for industry and technology pages, tied to project ids.

**Rules that held.** Studies stay labelled as studies with one line per page saying a study is not a delivery. No reviews exist, so no reviews section, ratings or testimonials. Credits only from `project.contributions`; others are "relevant specialists". No fact was added to any person's record.

**Brand marks (26 Dec 2026).** Technology and product names that have a brand file in `public/brands/` show that mark first, then the name (`src/components/BrandMark.tsx`, map in `src/lib/brand-marks.ts`). The name stays in the text. Practices such as SEO, RAG and CI/CD stay as text. Screenshots: `docs/screenshots/brand-logos-hq/`.

**Verified on 24 Dec 2026.** `tsc --noEmit` clean, `eslint src` clean, `vitest run` 224 tests in 28 files pass. 29 key routes return 200 on the dev server. Agents captured full-page screenshots at 1440 and 390 under `docs/screenshots/mission-010/` (`landing2`, `final/nav`, `final/promoted`, `final/discover`, `final/engage`, `pricing2`, `brief`) and reported no horizontal overflow and no console errors. Forms were tested with intercepted requests only.

**Not verified / open.**
- `next build` was not run locally (it would overwrite `.next` under the running dev server); rely on the pull request build.
- The legacy redirect `/work/verification-workflows` returns 404 on the dev server; the server started before `next.config.ts` was written, so it probably needs a restart.
- Safari, Firefox, real touch devices, screen readers and frame rate were not tested. No real enquiry was sent.
- Every specialist's `record` (career history) is empty, so profiles show none.
- AI and DevOps technologies (LLMs, RAG, Docker, Kubernetes) have specialists but no project record.
- Owner decisions pending: one primary button wording site-wide ("Start a project" or "Get a free project review"), real launch-offer dates, a larger founder photo, 10 or 11 public profiles, whether `/check` regains its "who runs it" block.
- Legal documents are still unpublished drafts. Section 5 infrastructure blockers are unchanged.

---

## 1. The system — "The Open Product Studio"

The owner **provisionally accepted** this visual foundation (rated the whole 5.5/10 before
the last round of page work). Do not re-theme it.

| Role | Value |
|---|---|
| Cloud (ground) | `#F8F9FC` · white `#FFFFFF` · tint `#EEF1F8` |
| Graphite (type) | `#171923` · soft `#4B5166` · mute `#6F758B` · line `#E1E5F0` |
| Pulse Blue (action) | `#3545EE` · deep `#2632C9` |
| Mist / Mint / Coral | `#E3E8FF` · `#D9F7E8` (text `#0C6B43`) · `#FF6547` (soft `#FFE4DD`) |
| Typeface | Geist, one family for everything. IBM Plex Mono for data only. |

System file: `src/app/pulse.css` (classes prefixed `bp-`). Page headings are 44–64px on
desktop. Radii 10 / 16 / 24. Motion: rise, cover reveal, panel cross-fade; one ease; all
complete under `prefers-reduced-motion`.

`--font-jakarta` still carries the typeface (name kept so legacy CSS follows), and
`globals.css` keeps its old token **names** with the new palette's values.

### Rejected by the owner — do not bring back

| Rejected | Meaning |
|---|---|
| Navy / electric blue / lime, "Living Blueprint" | The original system |
| Bone grounds, giant condensed headings, italic serif, editorial layouts | Rated 4/10 |
| Client-site screenshots as imagery | Nothing from `public/project-shots` / `lot.imageUrl` |
| Heartbeat / ECG / pulse-signal graphics | In any form |
| Rotating names in the headline; the logo as the whole hero | Homepage hero rules |
| Rows of same-shaped cards, bento grids, decorative numbering | "Reduce card containers" |
| Fake product interfaces, simulated AI | Products and contact |

---

## 2. Local restoration and publication scope

The owner approved a redesign of the homepage hero and process, People, personal portfolios, Capabilities, Products and Start a project. The five-choice graph remains. Give each person equal space in the directory. Real project names and the original product images remain available. The owner’s development server is at [localhost on port 3210](http://localhost:3210). This work is local.

| Register | Coverage |
|---|---|
| Internal records | 64 in `src/content/master.ts`. The attachment accounts for 44 after consolidation and the repository supplies 20 additional entries. These count records, including internal initiatives, and do not count signed contracts. |
| Named studies | 17 product names restored for local review. Their scopes describe engineering patterns. A product name, URL, screenshot or match in the graph does not establish delivery, attribution, employment or rights to distribute client materials. |
| Studio | 3 entries cover Relay, the Clipdesk prototype and the Breakthrough Pulse website. The products page focuses on the first two. Public product releases have not been verified. |
| Remaining records | 42 held for evidence or permission, one explicitly excluded and one outside the software catalog. The excluded engagement has no public example or marketing asset. |
| Work catalog | 29 dedicated pages in total. The 17 named studies and 3 studio entries appear alongside 9 general engineering studies. The general studies do not add to the engagement count. |
| People | 17 internal records and 10 public profiles. Two explicit project credits connect Aneeb to Relay and the studio website as product owner. The other nine profiles link to relevant studies by skill. They have no approved personal project credits in this build. |

The named studies include DeepIDV, Sully.ai, OLX Mall, Dubizzle Motors, Fullscript, Magaloop, myUsta, WearMeOut.ai, Boolerize, Mythos Archive, SBA 504 Loan Hub, Clearance AI, Evidero, ThirdApp, Noti, MinIO and NexaCare Tech.

The internal register keeps mythology and AI knowledge architecture separate. It groups the property platform names together and treats the browser extension and the recruiter product as one project. Proposed aliases and candidate people remain internal. Fizza has an independent practice. Mehak and NajiUllah have historical associations. Hassan’s proposed collaboration and all availability require confirmation. The directory retains the existing public spelling for Zaira. Initials stand in for Zaira, Mehak and Aleena.

## 3. Page inventory

| Routes | Implementation and scope |
|---|---|
| `/` | Three client goals, an eleven-project library, selected work, matching profiles with access to all ten people, the capabilities graph, four steps and a free review form. |
| `/team`, `/team/[slug]` | `components/pulse/people/TeamIndex.tsx`, `TeamGrid.tsx`, `TeamCard.tsx` and `Profile.tsx`. Seven expertise filters, search and shareable project links lead to individual portfolios with a personal introduction, toolkit, studies, credits, offers and a free in-browser assistant. |
| `/missions`, `/missions/[slug]` | `components/pulse/Explorer.tsx` uses five buyer needs with animated paths on desktop and filtered lists on mobile. Projects shuffle on each visit and on demand. Selecting someone puts their credited work first, followed by the same studies as their portfolio. The six original engagement routes and eleven specialist discipline pages share published pricing. |
| `/work`, `/work/[slug]` | `components/pulse/work/` contains the featured project, visual collection, compact index, six filters, walkthroughs, project links and previous/next navigation. The original named paths work directly. Interim addresses redirect to the named paths. |
| `/products`, `/about`, `/standard` | Interactive Relay and Clipdesk examples use illustrative data. Both retain their internal status. The other pages cover ownership, professional relationships and links. |
| `/direct`, `/direct/[slug]` | Separate enquiry directory and individual briefs. Studio contact does not promise a particular person is available. |
| `/pricing`, `/start`, `/contact`, `/read`, `/check`, `/session`, `/first-slice`, `/second-chair`, `/how-it-works`, `/match` | The six-step brief supports editing, download and a separate consent step. Pricing, contextual links, form origins and sample work remain available. The published ladder in `src/content/ladder.ts` remains authoritative. |
| `/careers`, `/security`, `/notices`, `/legal`, `/legal/data` | Careers fallback, contact and policy navigation. Only current public documents can reach the document pages or downloads. Unpublished document links lead to the legal index. |
| `/workspace`, `/workspace/verify` | **The client surface.** Passwordless email access to a private per-client workspace. Lists only that client's own enquiries with status, next action, the assigned representative (shown only when Kept returns an approved public slug) and published replies. Scoped by `client_id`; never reads the raw payload, notes, budget or staff outcome. Served `noindex`, `no-store`, `no-referrer`. |
| `/demo/*`, `/portal` | Seeded sample workspace used for design review. **Not** the client surface. `/portal` sits behind the studio session and shows sample data. |
| `/admin/login`, `/admin`, `/studio/*`, `/access` | Studio operations desk, sign-in and shared workspace styles. Session guards remain in place. |
| Private brief, read, match, report and candidate URLs | Generic, non-indexable metadata. Private preview links no longer read client data. |
| `/lab`, `/design`, `/report`, `/edpulse`, error pages | Inspected supporting pages, report landing, legacy redirect and missing-page handling. The design reference remains outside the sitemap. |

### Content and assets

- `src/content/projects.ts` contains the public catalog. Personal credits come from explicit contributions. `lots.ts` and `catalogue.ts` adapt these entries to the existing intake and matching workflows.
- `src/content/capabilities.ts` holds the five needs and eleven disciplines. `src/lib/intake/origin.ts` resolves only recognized referral IDs. Original prices and operational endpoints remain in place.
- `src/content/master.ts` is server-only. The reference flag permits a named study in this local review. Never use candidate lists as credits. The source attachment remains outside public assets. Three sensitive legacy logos are preserved locally outside the public tree in `.data/mission008/withdrawn/`.
- All 14 owner-supplied files in `public/projects/` are referenced by the shared catalog. `ProjectArt.tsx` preserves the complete image. Original illustrations remain available when there is no image. Some source images contain the product vendor’s own marketing claims. Review their use and rights before external publication.
- Social previews and JSON-LD use the public data. The sitemap omits token pages, internal records and draft documents.

### Portfolio maintenance

- Add confirmed HTTPS links to the relevant person in `src/content/specialists.ts` using `linkedin`, `upwork` or `github`. LinkedIn links for Aneeb and Aleena are present. Where a LinkedIn or Upwork URL is missing, `Networks.tsx` displays a local preview using public profile information. No invented profile URL, ratings or client history enter metadata.
- The curated studies in `src/components/pulse/people/portfolio.ts` feed the directory, capability graph and portfolio assistants. A project can link back to a filtered directory at `/team?project=deepidv`. Confirmed contributions come from the public project entry.
- Each assistant identifies itself and uses local rules, the published profile and curated guidance. It has no model subscription, remote inference, live messaging or availability lookup. Visitors can choose to transfer their latest question or a three-answer draft to Contact. A one-time key in the same tab carries the note. The client removes it after loading the form. Only the visitor can submit the reviewed note.
- The homepage uses supplied product artwork in the hero. Portraits appear in the profiles and capabilities graph. The shared project cover uses original product assets or a vector cover when artwork is missing. The earlier [generated concepts](screenshots/mission-009/originals/) are unused.

## 4. Homepage review on 24 December 2026

The [new product](http://localhost:3210/?goal=new-product), [existing product](http://localhost:3210/?goal=existing) and [AI integration](http://localhost:3210/?goal=ai) links select a path defined in `src/components/pulse/homePaths.ts`. Each path connects its featured study, selected work and people to a starting need in the graph. Changing the need in the graph updates the offer, brief and enquiry prompt. The form preserves an unsent draft. The directory distinguishes project credits from related studies.

Review [desktop](screenshots/landing/home-1440.png), [mobile](screenshots/landing/home-390.png), [selected work](screenshots/landing/work-1440.png) and the [browser checks](screenshots/landing/checks.json). The production build generated 164 outputs. All 192 tests passed. Chromium checked the three paths at 14 widths. All 50 tested local destinations resolved, including the existing redirect from the unpublished privacy policy to the legal overview. Form requests used local test responses.

### Previous verification on 23 December 2026

The local production build generated 164 outputs. TypeScript, ESLint on changed TypeScript files and 183 tests in 23 files passed. Chromium checked 101 page routes at 1440 × 1000 and 390 × 844, including all 91 sitemap entries. No horizontal page overflow or broken images were detected. The run checked 105 distinct local link paths, ten interim redirects, and 56 distinct 1200 × 630 sharing images for work, people, disciplines and engagements. Canonical URLs and structured data were checked on those 56 detail pages.

The browser exercised all 112 work filter options, seven directory groups, the five needs, search, reset, a combined query, a walkthrough and a mocked contact submission. The interaction run covered the 15 project filters, project links back to the directory, ten portfolio assistants, social previews, guided notes, four steps in each product example, the brief download and mocked submissions. The graph passed keyboard, hover, touch and shuffle checks. Additional width checks covered 320, 768 and 1024 px.

[Review the six-page overview](screenshots/mission-009/overview.jpg) or [download the four full-resolution images](screenshots/mission-009/project-artwork.zip). [The previous desktop and mobile screenshots](screenshots/mission-009/) include the homepage, all ten portfolios, the directory, Capabilities, Products and Start. [Route checks](screenshots/mission-009/verification.json) and [interaction checks](screenshots/mission-009/flows.json) cover rendering, filters, chat, the brief and mocked form submissions. [Earlier captures](screenshots/mission-008/) remain available. Screenshots are local and ignored by Git.

## 5. Remaining evidence and infrastructure

- Confirm external publication permission, individual roles and any outcome figures before release. Original product materials are included for the requested local review. No new claims of ownership or testimonials were inferred from them.
- The database was previously unreachable. No authenticated workspace data, persistence, uploads, live mail, scheduling, third-party integrations or external destination content were verified. Browser form posts were intercepted. Unauthenticated workspace requests and draft PDF, text and comparison requests returned 404 as expected.
- Document templates remain drafts. No approved legal text was supplied. The public document index provides contact information.
- The authenticated interiors were reviewed in source only. No session was fabricated or bypassed. No real enquiries were sent.

## 0h. Client platform (28 Dec 2026)

The client workspace is now a **workroom per project**, not a request list.
Routes: `/workspace/projects`, `/workspace/projects/[id]` with tabs for updates,
roadmap, deliverables, documents, decisions, handbook and handover, plus
`/workspace/notifications`. Code: `src/app/workspace/projects/**`,
`src/components/workspace/Workroom.tsx`, `src/lib/platform/**`.

The operations desk gained `/admin/clients`, `/admin/projects/[id]` with
contextual tabs, `/admin/updates` and `/admin/deliverables`, and grouped
navigation (Work, Delivery, Growth, System).

Access rule, in one place (`src/lib/platform/access.ts`): an **active membership**
in the organization **and** an explicit **participant row** on the engagement
**and** `visibility = 'published'`. Membership is never granted by email domain.
Ten integration tests break each condition in turn.

Migrations `0014`–`0017` are additive. They are **not applied to production**.
Full record: `docs/MISSION-005.md`; design: `docs/PLATFORM-DESIGN-SYSTEM.md`;
security: `docs/PLATFORM-SECURITY.md`; release: `docs/PLATFORM-RELEASE.md`.

The portal and the desk use the landing page's tokens: bright ground, Geist,
cobalt action, coral attention, soft cards. An earlier warm-serif direction was
rejected as off-brand and removed.
