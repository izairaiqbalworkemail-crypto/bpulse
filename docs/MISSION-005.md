# MISSION 005 — THE CLIENT PLATFORM

**Date:** 28 December 2026
**Branch:** `main`, working tree
**Constraint honoured:** no deploy, no production write, no commit of unrelated
work. Migrations were applied to isolated databases only.

---

## 1. Executive summary

The single-page operations desk and the request-list client workspace are now a
platform.

A customer has a permanent workroom for each project: its stage, roadmap,
published engineering updates, deliverables with versioned approval, documents,
decision records, a product handbook and a handover checklist. A studio member
can author every one of those from the operations desk, and can invite a
stakeholder explicitly.

The access rule is one function, enforced in SQL: an active membership in the
organization, an explicit participant row on the project, and published
visibility. It is covered by ten integration tests and a browser isolation test.

The portal and the desk were re-skinned to the landing page's language — bright
ground, Geist, one cobalt action, coral for attention, soft cards — after an
earlier warm-serif direction was rejected as off-brand.

**Not done:** outbound email is blocked on a Resend domain verification, object
storage is local-only, and nothing was deployed.

---

## 2. Completed features

### Client portal

| Feature | Route |
|---|---|
| Personal home: the one thing that needs you, stage rail, activity since the last visit, project index | `/workspace` |
| Project index | `/workspace/projects` |
| Project overview: latest updates, deliveries, facts, team, milestones | `/workspace/projects/[id]` |
| Published update timeline | `/workspace/projects/[id]/updates` |
| Roadmap with estimate/commitment marked | `/workspace/projects/[id]/roadmap` |
| Deliverables, version history, approve or request changes | `/workspace/projects/[id]/deliverables` |
| Documents with authorized download | `/workspace/projects/[id]/documents` |
| Published decision records | `/workspace/projects/[id]/decisions` |
| Searchable handbook | `/workspace/projects/[id]/handbook` |
| Handover checklist | `/workspace/projects/[id]/handover` |
| Notification centre | `/workspace/notifications` |

### Operations desk

| Feature | Route |
|---|---|
| Client list and project creation from an enquiry | `/admin/clients` |
| Project record with contextual tabs | `/admin/projects` |
| Update drafting, publishing, withdrawing | project → Updates |
| Milestones | project → Milestones |
| Deliverables and version submission | project → Deliverables |
| Document upload, clear, revoke | project → Documents |
| Decision records | project → Decisions |
| Handbook articles with private internal notes | project → Handbook |
| Handover items | project → Handover |
| Stakeholder invitation, removal, engineer assignment | project → People |
| Cross-project update and delivery queues | `/admin/updates`, `/admin/deliverables` |

### Platform

- Organizations, memberships, engagements, participants, request links.
- Milestones, updates, deliverables, versions, reviews.
- Documents, decisions, knowledge, handover, notifications, preferences.
- Assigned engineers and a last-visit marker.
- Notification records with best-effort email and recorded delivery state.
- Private document storage with quarantine, traversal protection and authorized
  download.
- Grouped operations navigation.

---

## 3. Incomplete features

| Feature | State | Why |
|---|---|---|
| Outbound email | **Blocked** | Resend domain `notify.bpulse.dev` is unverified |
| Production object storage | **Blocked** | No bucket or credentials exist |
| Malware scanning | **Blocked** | No scanner available; uploads quarantine by default |
| Production deployment | **Not performed** | Owner action; see §14 |
| Real-time delivery | **Not built** | Polling and refresh; no permanent infrastructure added |
| Payment or legal acceptance | **Not built** | No business rule defines them |
| Kept-originated updates | **Not wired** | The schema supports it (`kept_update_ref`), the contract is not extended |

---

## 4. Changed files

**Database:** `drizzle/0014_client_engagements.sql`,
`drizzle/0015_client_delivery.sql`, `drizzle/0016_client_knowledge.sql`,
`drizzle/0017_engagement_engineers.sql`, `src/lib/db/schema.ts`.

**Platform library:** `src/lib/platform/access.ts`, `queries.ts`,
`admin-queries.ts`, `admin-actions.ts`, `client-actions.ts`, `notify.ts`,
`storage.ts`, plus four test files.

**Client portal:** `src/app/workspace/page.tsx`, `layout.tsx`,
`projects/**`, `notifications/**`, `workspace.module.css`,
`src/components/workspace/Workroom.tsx`, `ProjectTabs.tsx`, `DeliveryDecision.tsx`,
`HandbookSearch.tsx`, `NotificationList.tsx`, `VisitMarker.tsx`, `AppNav.tsx`,
`Icon.tsx`.

**Operations desk:** `src/app/admin/clients/**`, `projects/**`, `updates/**`,
`deliverables/**`, `admin.module.css`, `src/components/admin/ActionForm.tsx`,
`CreateEngagementForm.tsx`, `DocumentUpload.tsx`, `EngagementSettingsForm.tsx`,
`ProjectAdminTabs.tsx`, `AdminNav.tsx`, `AdminIcon.tsx`, `navItems.ts`.

**API:** `src/app/api/admin/documents/**`,
`src/app/api/workspace/documents/[id]/route.ts`.

**Other:** `src/lib/email.ts` (notification email), `src/lib/admin/format.ts`
(date type), `src/lib/security/studio-auth.ts` (development cookie name),
`scripts/seed-platform.mjs`, `.gitignore`.

**Not modified:** the public site, SEO routes, the Kept integration, the request
and conversation surfaces, migrations `0000`–`0013`.

---

## 5. Architecture decisions

| Decision | Reason |
|---|---|
| The access rule lives in one function, in SQL | No caller can fetch broadly and filter in JavaScript |
| Membership is explicit, never a domain match | The mission forbids domain-granted access |
| A 404, not a 403, for an unauthorized project | It confirms nothing about the project's existence |
| Approval references a version, not a deliverable | A later version cannot inherit an earlier approval |
| The in-app notification is written before the email | A mail outage never loses the record |
| Uploads quarantine by default | No scanner exists, so nothing unreviewed reaches a client |
| Local storage in development, refusal in production | A silent public fallback would leak customer files |
| The portal uses the landing page's tokens | The earlier warm-serif direction was rejected as off-brand |

---

## 6. Migration ordering

`0014` organizations and engagements → `0015` delivery → `0016` knowledge and
notifications → `0017` engineers and the last-visit column.

All additive. None drops, renames or rewrites an existing object. Rehearsed from
an empty PostgreSQL 17 database: all 17 migrations apply in order.

---

## 7. Database verification

| Check | Result |
|---|---|
| Fresh install, all 17 migrations | PASS |
| Upgrade from the previous 13-migration schema | PASS |
| New tables present | PASS |
| `workspace_clients.last_seen_at` present | PASS |
| Composite foreign keys enforced | PASS |
| Unique constraints (org+client, deliverable+version, engagement+kept ref) | PASS |
| No destructive statement in any new migration | PASS |

Databases used: `mg5_int` (browser seed) and `mg5_test` (integration tests), both
isolated PostgreSQL 17 clusters on port 55432.

---

## 8. Security verification

| Check | Result |
|---|---|
| Cross-client project access | PASS |
| Organization member without a participant row | PASS, denied |
| Participant without a membership | PASS, denied |
| Internal engagement hidden from its owner | PASS |
| Revoked membership ends access immediately | PASS |
| Draft update never rendered for a client | PASS, browser |
| Internal handbook note never rendered | PASS, browser |
| Document traversal refused | PASS, unit |
| Delivery decision concurrency | PASS |
| Superseded version cannot be approved | PASS |
| Notification preference suppression | PASS |
| Malformed identifiers refused without a query | PASS |
| Penetration test | NOT TESTED |
| Dependency audit | NOT TESTED |

Detail: `docs/PLATFORM-SECURITY.md`.

---

## 9. Test results

| Suite | Result |
|---|---|
| `pnpm typecheck` | clean |
| `pnpm lint` | clean |
| `pnpm build` | OK |
| Unit | **350 passed, 63 skipped, 413 registered** |
| Integration enabled | **413 passed, 0 skipped** |
| Browser (Chromium) | **17 passed** |

New coverage: 26 automated assertions across access, decisions, notifications
and storage, plus the browser isolation, leakage, journey and accessibility
tests.

---

## 10. Browser results

| Check | Result |
|---|---|
| Client pages at 320, 360, 390, 430, 768, 1024, 1280, 1440, 1920 | PASS |
| Operations pages at 390, 768, 1440, 1920 | PASS |
| Horizontal overflow on any page | none |
| Console errors on any page | none |
| One `main` and one `h1` per client page | PASS |
| No unnamed link, button or field | PASS |
| Second client cannot read the first client's project | PASS |
| Draft update and internal note absent from client HTML | PASS |
| Approve a delivery, then read it back on a fresh document | PASS |

---

## 11. Screenshots

113 images in `docs/screenshots/mission-005/`, every client section at 390, 768
and 1440, every operations section at 390 and 1440, plus the isolation, leakage
and journey states.

---

## 12. Deployment URLs

| Surface | URL | State |
|---|---|---|
| Public site | `https://www.bpulse.dev` | Live, previous release |
| Client portal | `https://www.bpulse.dev/workspace` | Live, previous release |
| Operations desk | `https://www.bpulse.dev/admin` | Live, previous release |
| This release | — | **Not deployed** |

The last production deployment is `bpulse-2sx1ukhq9`, from the previous sync.

---

## 13. Production status

| Check | State |
|---|---|
| Site reachable | Yes |
| Migrations `0000`–`0013` applied | Yes |
| Migrations `0014`–`0017` applied | **No** |
| Client platform tables present | **No** |
| Production data modified by this mission | No |

The new code will fail against production until `0014`–`0017` are applied. That
is why it was not deployed.

---

## 14. Remaining configuration

| # | Action | Owner |
|---|---|---|
| 1 | Verify `notify.bpulse.dev` in Resend, add the records in Cloudflare, set `RESEND_FROM` | Owner |
| 2 | Configure production object storage | Owner |
| 3 | Decide whether uploads need malware scanning | Owner |
| 4 | Apply `0014`–`0017` on the session pooler, then deploy | Owner |
| 5 | Run the journey in production with a labelled test enquiry | Owner |

---

## 15. Known limitations

- Email does not leave the system. The in-app record is always written.
- Documents cannot be uploaded in production until storage is configured.
- No malware scanning; uploads quarantine by default.
- In the development server a `notFound()` inside a streamed layout returns the
  not-found UI with status 200. No data is exposed; the production build sets 404.
- The portal is not real-time. A published update appears on the next load.
- The seed script is development tooling and refuses any non-local host.

---

## 16. Rollback instructions

| Scenario | Action |
|---|---|
| Application regression | Roll back the Vercel deployment. The new tables are unused by the old code. |
| Schema must go | Drop the new tables in reverse order; drop `workspace_clients.last_seen_at`. Nothing existing references them. |
| Data must be restored | `RESTORE_ALLOW_PRODUCTION=1 pnpm db:restore <dump>` |

The exact SQL is in `docs/PLATFORM-RELEASE.md` §6.

---

## 17. Exact next action

Apply migrations `0014`–`0017` to production on the session pooler, confirm the
ledger reads 17 and the new tables exist, then let the merge deploy and verify
`/`, `/workspace`, `/check` and `/api/status`.

```bash
DATABASE_URL="postgres://postgres.<project>:<pw>@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require" \
  pnpm db:migrate
```

Do not deploy before the migrations. The portal queries tables that do not exist
in production yet.
