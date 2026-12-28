# MISSION GLOBAL 005 — Premium Studio Operations Application

**Date:** 28 Dec 2026
**Constraint honoured:** no commit, no push, no deploy, no production data
modified. Everything here is uncommitted work in the working tree, plus
read-only verification against an isolated database.

**Starting point:** `docs/MISSION-GLOBAL-004.md`, the single-page `/admin` desk
with seven views behind a `?view=` query and a marketing-style page hero.

---

## 1. What changed

The operations desk is now an application rather than a page.

| | Before | Now |
|---|---|---|
| Shell | one page, a 30px hero, view tabs | persistent sidebar, mobile bar + scrollable nav |
| Navigation | `?view=` inside one file | one route per section, deep-linkable |
| Headings | oversized marketing hero | compact page head, 22px title |
| Density | wide whitespace, tables with 3px padding | 6px sidebar items, 9px table cells, 1px separators |
| States | a count, a table, or nothing | measured / untracked / unavailable, with words for each |

### 1.1 Routes

| Section | Route | What it does |
|---|---|---|
| Overview | `/admin` | Actionable counts and a live activity feed |
| Inbox | `/admin/inbox` | Searchable list + detail panel |
| Pipeline | `/admin/pipeline` | Commercial queue with filters + side editor |
| Follow-ups | `/admin/follow-ups` | Lead actions due, and report chases |
| Reports | `/admin/reports` | Every report sent, with opens |
| Candidates | `/admin/candidates` | Hiring gate board |
| Jobs | `/admin/jobs` | Roles and their applicants |
| Synchronization | `/admin/sync` | Kept projection queue and failures |
| Analytics | `/admin/analytics` | The funnel over 30 and 90 days |

A tenth route, **Conversations**, was built in parallel by another agent. It is
documented in §7 and was not modified.

### 1.2 Legacy URLs

Every `/admin?view=…` bookmark still resolves. The Overview redirects the old
keys to their new routes:

| Old | New |
|---|---|
| `?view=inbox` | `/admin/inbox` |
| `?view=pipeline` | `/admin/pipeline` |
| `?view=follow-up` | `/admin/follow-ups` |
| `?view=reports` | `/admin/reports` |
| `?view=candidates` | `/admin/candidates` |
| `?view=jobs` | `/admin/jobs` |
| `?view=sync` | `/admin/sync` |
| `?view=numbers` | `/admin/analytics` |

Browser-verified: `/admin?view=inbox` lands on `/admin/inbox` with the Inbox
heading and the Inbox item marked current.

---

## 2. Application shell

| Element | Detail |
|---|---|
| Sidebar | 236px, sticky, `100dvh`, right border, tinted ground |
| Nav item | 6px/8px padding, 13px, 7px radius, hover tint, active white with a hairline |
| Badges | Inbox and Follow-ups counts; coral pill only when non-zero |
| Account | avatar with initials, "Studio", the session email, sign out |
| Mobile | sidebar hidden below 1024px; sticky bar + horizontally scrollable nav |
| Content | max 1320px, 22px top padding, `clamp(16px, 3vw, 40px)` gutters |
| Accessibility | skip link, `aria-current`, `aria-label` on the nav, labelled controls |

The shell reuses the client workspace's tokens and proportions
(`--bp-cloud`, `--bp-line`, `--bp-graphite`, 236/248px sidebar, 1.6px stroke
icons) so the studio and the client share one language without sharing a
surface.

---

## 3. Overview

Six counts, each a link to the queue that resolves it.

| Count | Definition | Routes to |
|---|---|---|
| New enquiries | `outcome = 'new'` and not closed | `/admin/inbox?outcome=new` |
| Unassigned leads | open enquiries with no owner | `/admin/pipeline?owner=` |
| Overdue follow-ups | next action date before today, not closed | `/admin/follow-ups?due=overdue` |
| Proposals awaiting decision | `proposal_status = 'sent'`, not closed | `/admin/pipeline?proposal=sent` |
| Won in 30 days | `outcome = 'paid'` in the window | `/admin/analytics` |
| Synchronization failures | failed Kept projections, or **unavailable** | `/admin/sync` |

The three that need a human are lifted into a **Needs attention** block above the
rest. When none do, the page says so in words rather than showing six zeros.

The activity feed is a real union of three tables — enquiries, published replies
and lead updates — newest first, each with a link to the lead record.

### 3.1 The one inconsistency found and fixed

The Overview counted an enquiry with **no lead row at all** as unassigned. The
pipeline, which read from `submission_lead`, did not list it. Two views disagreed
about the size of the queue.

The pipeline now starts from `submissions` and **left-joins** `submission_lead`,
so an enquiry nobody has opened appears as unassigned. The two views agree, and
an integration test holds the line.

---

## 4. Inbox

A list on the left, a detail panel on the right, one screen.

| Capability | How |
|---|---|
| Search | address, type, source and submitted text, in SQL |
| Filter | owner (with existing-owner suggestions), qualification, status |
| Read | the full submitted payload, key by key |
| Assign | owner in the lead editor |
| Qualify | qualification in the lead editor |
| Next action | text and date |
| Review replies | the existing reply composer, unchanged |
| Open the lead record | a link into the pipeline |

The active list item is highlighted, and every filter is part of the URL, so a
filtered queue can be bookmarked or sent to someone.

### 4.1 A data-loss bug caught by testing

The first inbox editor hardcoded `proposalStatus: "none"`, empty notes and an
empty first-response date. Saving from the inbox therefore **erased** those
fields.

It now loads the real lead state and sends it back. The browser test asserts the
saved values survive a reload, and a seeded proposal survived the full run.

---

## 5. Pipeline

| Filter | Notes |
|---|---|
| Search | client, owner, next action or internal note |
| Owner | datalist of existing owners plus `unassigned` |
| Qualification | the four-value vocabulary |
| Proposal | none / draft / sent / accepted / declined |
| Next action | overdue / today / upcoming / scheduled |
| Clear | shown only when a filter is active, with the count |

The editor is a side panel, so the queue stays in view while a record changes.
Saving reports `Saved` in a `role="status"` region; failure shows the server's
reason. Saving then re-renders the panel from the database.

The queue summary counts the **filtered** set, and the lead-editor rows say so.

---

## 6. Analytics

The funnel moved out of the pipeline into its own view, with two windows.

| State | Rendering |
|---|---|
| **Measured** | the number; a real zero reads `0 · none` |
| **Untracked** | `Not tracked`, with "never written to this database" |
| **Unavailable** | `Unavailable`, in the coral accent, with "the database did not answer" |

A legend above the table names how many stages are untracked and whether anything
was unavailable. The three analytics-only stages are named as such and never
rounded to zero. Revenue is `$0 · none` when nothing was won, and `Unavailable`
when the query did not answer.

The three-state model is enforced by `getPipeline`, which wraps each stage so one
failing query degrades that stage instead of the page.

---

## 7. Concurrent development

Another agent was implementing client communication in the same tree. What I
found and how it was handled:

| Their work | My handling |
|---|---|
| `src/app/admin/conversations/**` | **not opened for edit.** Read only, to understand the seam. |
| `src/lib/admin/conversation.ts` | not touched |
| `src/components/admin/ConversationControls.tsx` | not touched |
| `src/components/admin/ReplyComposer.tsx` (modified) | **not touched.** The inbox reuses it as-is. |
| `src/lib/workspace/replies.ts` (modified) | not touched |
| `src/lib/db/schema.ts` (modified at 15:18) | not touched |

They in turn integrated **into** my work rather than overwriting it:

| File | Their addition |
|---|---|
| `src/components/admin/navItems.ts` | a `Conversations` item and a `conversations` count key |
| `src/components/admin/AdminIcon.tsx` | a `conversations` icon |
| `src/components/admin/AdminNav.tsx` | `conversations` in `NavCounts` |
| `src/lib/admin/overview.ts` | `staffUnreadTotal().catch(() => 0)` in `getNavCounts` |

The navigation therefore carries ten items, and the shell renders all of them.
No messaging functionality was duplicated: the inbox reuses the existing
composer, and the conversation surface remains theirs.

### 7.1 The mid-mission break

At 15:18 their change to `client_replies` (a nullable `subject`, a new `channel`
and `sender_type`) made three files fail typecheck. I did not edit them. I kept
building, and by the end of the session their own fix had landed and typecheck was
green. The three errors were recorded as theirs, never "fixed" over their top.

### 7.2 Coordination note for whoever ships next

Their pages still use the old page chrome (`bg-paper`, `grid-container`,
`font-newsreader`) inside the new shell. They render, but the padding and the
heading sizes do not match the other nine sections. That is their change to
finish, not mine to make over their top.

---

## 8. Visual quality

| Principle | How it is met |
|---|---|
| Contrast | graphite on cloud, `--bp-mute` only for secondary text, never for a label carrying meaning |
| Spacing | 4/6/8/10/12/14/18/22 rhythm, no arbitrary values |
| Alignment | one page head across nine sections; one table primitive |
| Hierarchy | eyebrow → 22px title → 12.5px lede → 14px section title → 12.5px body |
| Controls | 28–30px targets, visible focus ring in Pulse Blue, `:active` at 0.985 |
| Density | 1px separators instead of cards; no decorative gradients anywhere |
| Motion | background/transform only, `var(--bp-ease)`, no layout animation |

Two review passes were run against the captured screenshots.

**Pass 1** found:

1. The inbox list title and meta were inline spans, so they ran together as
   `ada@example.com · Aneebproject-enquiry`. Both are now `display: block`.
2. The pipeline's `overdue · date` line wrapped mid-separator. Both the meta and
   the due line are now `nowrap`.
3. The synchronization count said "Kept projection needs attention" at **zero**.
   It now says "Nothing is waiting to be reconciled".

**Pass 2** found:

1. The inbox workflow controls were two unlabelled selects with `SAVE` buttons
   and a stray `value usd` field. They are now grouped under **Workflow status**
   and **Commercial outcome**, and the existing triage action was restored.
2. The job composer used the old square, full-width inputs inside the new shell.
   It now uses the same field, select and button primitives, with labels.
3. The pickers had a fixed 15rem width, which is why they looked cramped. They
   are now flexible and share `.pickerSelect` / `.pickerButton`.

---

## 9. Verification

### 9.1 Static

| Check | Result |
|---|---|
| `pnpm typecheck` | **clean** |
| `pnpm lint` | **clean** |
| `pnpm build` | **OK** |

### 9.2 Tests

| Suite | Result |
|---|---|
| Unit and component | **344 passed, 43 skipped, 387 registered, 54 files** |
| Full, integration enabled | **387 passed, 0 skipped, 54 files** |

Every existing test was preserved. The count grew because the concurrent agent
added conversation tests and this mission added format and queue tests.

New in this mission:

| Test file | What it holds |
|---|---|
| `src/lib/admin/format.test.ts` | 18 assertions on dates, relative time, initials, plurals and the "not counted" label |
| `src/lib/admin/lead.test.ts` | 8 more on `leadDue` and `summariseLeads` |
| `src/lib/admin/lead.integration.test.ts` | 12, including the queue-consistency and inbox-filter cases |

### 9.3 Browser

Every one of the nine sections was loaded and asserted:

| Section | Status | Heading | Nav current | Console errors |
|---|---|---|---|---|
| Overview | 200 | ✓ | ✓ | none |
| Inbox | 200 | ✓ | ✓ | none |
| Pipeline | 200 | ✓ | ✓ | none |
| Follow-ups | 200 | ✓ | ✓ | none |
| Reports | 200 | ✓ | ✓ | none |
| Candidates | 200 | ✓ | ✓ | none |
| Jobs | 200 | ✓ | ✓ | none |
| Synchronization | 200 | ✓ | ✓ | none |
| Analytics | 200 | ✓ | ✓ | none |

Workflows verified end to end:

| Workflow | Result |
|---|---|
| Legacy `?view=inbox` redirect | lands on `/admin/inbox` |
| Inbox search `Ada` | one row, the others gone |
| Clear filters | the queue returns |
| Owner filter `Aneeb` | one row |
| Open a row | the detail panel renders the lead editor |
| Save a next action | `Saved`, and the value survives a reload |
| Pipeline `due=overdue` | only the overdue lead |
| Pipeline `owner=unassigned` | only the unassigned enquiry |
| Pipeline `proposal=sent` | only the sent proposal |
| Pipeline `qualification=qualified` | only the qualified lead |
| Owner suggestions | `Aneeb`, `Madiha`, `unassigned` present |
| Analytics three states | six `Not tracked` cells, counted cells, the legend |

### 9.4 Screenshots

**33 screenshots** in `docs/screenshots/mission-005/`, every section at **390,
768 and 1440**, plus the two detail panels at all three widths.

| Section | 390 | 768 | 1440 |
|---|---|---|---|
| Overview | ✓ | ✓ | ✓ |
| Inbox | ✓ | ✓ | ✓ |
| Pipeline | ✓ | ✓ | ✓ |
| Follow-ups | ✓ | ✓ | ✓ |
| Reports | ✓ | ✓ | ✓ |
| Candidates | ✓ | ✓ | ✓ |
| Jobs | ✓ | ✓ | ✓ |
| Synchronization | ✓ | ✓ | ✓ |
| Analytics | ✓ | ✓ | ✓ |
| Inbox detail | ✓ | ✓ | ✓ |
| Pipeline detail | ✓ | ✓ | ✓ |

No horizontal overflow at any width, on any section.

---

## 10. Preserved

| Area | How |
|---|---|
| Commercial workflow | Every status, outcome, triage, reply and lead write is the same code, called from a new route |
| Business logic | No status, outcome or qualification vocabulary was changed |
| Existing tests | All kept; none deleted or weakened |
| Migrations 0010 and 0011 | Untouched. No migration was added by this mission. |
| Concurrent work | Not opened for edit, see §7 |
| Public marketing pages | Not touched |
| Client workspace | Not touched |
| API routes | Not modified; the pages call the same endpoints |

The only tracked files changed are the admin routes, the admin shell, the admin
CSS module, the lead/submissions query layers, and the presentation of three
picker components and the job composer. Every behaviour those components expose
is unchanged.

---

## 11. Remaining

| Item | Owner | Why it is open |
|---|---|---|
| Align the Conversations pages with the shell | the other agent | their surface, their styling |
| Add the Conversations count to the Overview | either | the nav has it, the overview does not |
| Close the analytics-only stages | owner | needs the analytics dashboard or a server-side event |
| Apply migration 0012 | owner | not applied outside the isolated database |
| Deploy the operations app | owner | nothing was deployed |

---

## 12. What was not done

- No commit, push, deploy, or production write.
- No migration added. The schema was not changed.
- No marketing page or client workspace file modified.
- No messaging functionality duplicated or rewritten.
- No concurrent file edited.
- No chart, gradient, sparkline or decorative panel invented to look busy.
- No number displayed that the database did not answer for.
