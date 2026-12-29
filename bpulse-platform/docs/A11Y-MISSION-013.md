# Mission 013 — accessibility sweep

**Date:** 29 Dec 2026  
**Scope:** Breakthrough Pulse platform client (`http://127.0.0.1:5175`) and studio (`http://127.0.0.1:5176`), API `http://127.0.0.1:8081`.  
**Method:** Playwright 1.66 in `bpulse-platform` with Chromium, Firefox, and WebKit. Sign-in used the real UI and the development mail catcher `GET /api/v1/dev/mail?email=`. The database was not truncated. Application source was not edited.

These applications are single-page shells. “Routes” below are in-app views, nested project/knowledge/conversation states, sign-in, and overlays.

This is an automated sweep plus targeted Playwright follow-up. It is not a human screen-reader pass, not a full WCAG audit, and not a substitute for VoiceOver/NVDA.

## Later source changes, not re-swept

The findings below are the pre-fix sweep. Later Mission 013 UI work changed source after this record was written. Those changes were not given a second axe pass, so this document is not a current violation list.

Source now includes:

- Message panes: `tabIndex={0}` and `aria-label="Messages"`.
- Studio Clients, Projects, Delivery, and Operations tables: focusable named `.table-wrap`.
- Contrast tokens `--ink-faint: #565c6b` and `--coral: #c43316`.
- Command palette combobox name `Search destinations`, plus the shared focus trap.
- Mobile navigation drawer uses the shared focus trap.
- Account menu returns focus to its opener after close.
- Client Knowledge category row scrolls inside the nav at narrow widths.

Still outstanding: human VoiceOver/NVDA, real Safari keyboard, true browser zoom, forced-colors, WebKit drawer/dialog confirmation, and a post-fix automated resweep. Studio table negative margin can still produce a few pixels of horizontal scroll; that was observed later on Delivery at 390 px and was not remeasured here.

---

## Browsers that ran

| Browser | Result |
| --- | --- |
| Chromium (Playwright) | Ran. Client and studio signed in. Nested client conversation/project confirmed on follow-up. |
| Firefox (Playwright) | Ran. Client and studio signed in, including nested client views. |
| WebKit (Playwright) | Ran. Client and studio signed in. Client nested views reached. Studio project-detail dialogs were not opened in the main pass (`Open` count was 0 in a later WebKit probe). Client keyboard journey failed in the main pass because the harness tried to request a new magic link; follow-up keyboard checks were partial. |

Accounts used:

- Client: `elena@northwind.example` (looked up read-only from `bpulse_platform`)
- Staff: `aneeb@bpulse.example`

---

## What was automated

For each browser, after UI sign-in:

- axe-core via `@axe-core/playwright`, tags WCAG 2 A/AA, 2.1 A/AA, 2.2 AA. Serious and critical violations recorded. Incomplete contrast nodes listed separately.
- Keyboard: first Tab, skip link, primary nav, opening Inbox/Projects, Ctrl+K palette, mobile drawer.
- Dialogs: open, axe, Tab cycle (12 tabs), Escape, focus after close.
- Form checks: empty/invalid email on both sign-in forms; empty new-conversation topic; empty request-changes note (Firefox/WebKit; Chromium on follow-up); new-project dialog present.
- `prefers-reduced-motion: reduce` emulation and computed animation/transition duration.
- Accessible names for visible controls; `lang`; skip link; `h1`; landmarks. This is role/name inspection, not listening with a screen reader.
- 200% CSS zoom on a 1280-wide viewport, plus a 640 CSS-px reflow check (200% of 1280).
- Widths 320, 390, 768, 1280, 1920: horizontal overflow and whether navigation is reachable (drawer below 1024, rail at 1280/1920).
- Extra axe at 390 and 1280 on each main view.

Harness lived outside the repo (`/tmp`). Existing `tests/e2e/verification.spec.ts` was not modified.

---

## Routes covered

### Client

| View | Chromium | Firefox | WebKit | Notes |
| --- | --- | --- | --- | --- |
| Sign in | yes | yes | yes | No skip link / `main` (auth layout). |
| Today | yes | yes | yes | |
| Inbox | yes | yes | yes | |
| Inbox conversation | follow-up | yes | yes | Composer labelled “Message”. Main Chromium pass recorded Today’s `h1` because the thread click missed; follow-up opened a thread. |
| Projects | yes | yes | yes | |
| Project detail (Atlas Design System) | follow-up | yes | yes | Includes deliverables / request-changes form. |
| Knowledge | yes | yes | yes | Horizontal overflow at 320/390/768. |
| Knowledge article | yes | yes | yes | |
| Account | yes | yes | yes | Sign-out and revoke confirmations. |
| Command palette | yes | yes | yes | |
| Account menu | yes | yes | yes | |
| Mobile nav drawer (390) | yes | yes | yes | |

### Studio

| View | Chromium | Firefox | WebKit | Notes |
| --- | --- | --- | --- | --- |
| Sign in | yes | yes | yes | |
| Overview | yes | yes | yes | |
| Inbox | yes | yes | yes | |
| Inbox conversation | yes | yes | yes | |
| Clients | yes | yes | yes | Add contact / Invite dialogs. |
| Projects | yes | yes | yes | New project dialog. |
| Project detail | yes | yes | partial | Chromium/Firefox opened publish, grant access, new deliverable, handover item. Record decision opened on Chromium follow-up. WebKit main pass did not open project-detail dialogs. |
| Delivery | yes | yes | yes | |
| Knowledge | yes | yes | yes | Category / article dialogs. |
| Operations | yes | yes | yes | Invite dialog. |
| Command palette, account menu, nav drawer | yes | yes | yes | |

Submit-new-version dialog was visible on Chromium follow-up and was not axe-scanned. Client handover confirmation UI was not exercised. Document upload uses a visually hidden file input triggered by a labelled button; the native picker was not opened.

---

## Serious violations (axe serious/critical)

Reproduced across engines unless noted.

### 1. Scrollable regions without keyboard access — `scrollable-region-focusable`

Message streams (`.pane__body`) on client and studio inbox, including with a conversation open. Studio tables (`.table-wrap`) on Clients, Delivery, Operations, especially at 390px where the table actually scrolls.

Impact: a keyboard user cannot focus the scroll container; if the region has no focusable descendant in view, arrow/page scrolling of that pane is unavailable.

Likely files:

- `packages/ui/src/conversation.tsx` (`MessageStream` / `.pane__body`)
- `packages/ui/src/styles.css` (`.pane__body`, `.table-wrap`)

Small safe fix shape (for the lead, after screenshots): `tabIndex={0}` plus a name such as `aria-label="Messages"` / `aria-label="Table"`, or ensure a focusable control is always inside the scroller.

### 2. Colour contrast — `color-contrast`

| Pair | Measured | Where |
| --- | --- | --- |
| `#d9401c` on `#ffffff` | 4.46:1 (needs 4.5:1) | Account “Sign out” (`.btn--danger`), account menu danger item, revoke confirm |
| `#666c7c` (`--ink-faint`) on `#e9e9ed` | 4.33:1 | Today notice meta `.notice-list__meta` (Firefox, WebKit, first Chromium pass). Chromium follow-up after notices loaded did not re-report it. |
| `#666c7c` on `#e7e7f2` | 4.27:1 | Command palette group label `.palette__group` |
| Drawer chrome | as low as 1.02–2.78:1 | Mobile nav drawer. Chromium studio drawer flagged brand caption and item labels. Some WebKit dialog ratios (1.6–2.0) look like overlay compositing and need a human look. |

`--ink-faint` was darkened to `#666c7c` for 4.6:1 on the default paper/surface. It still fails on tinted notice and palette backgrounds.

Likely files:

- `packages/design-tokens/tokens.css` (`--coral`, `--ink-faint`)
- `packages/ui/src/styles.css` (`.btn--danger`, `.menu__item--danger`, `.palette__group`, drawer)
- `apps/client/src/app.css` and `apps/studio/src/app.css` (`.notice-list__meta`)

### 3. Dialog / overlay keyboard behaviour (not always an axe rule)

Standard `Dialog` (`packages/ui/src/overlays.tsx`) trapped focus and restored it on Chromium and Firefox for every dialog opened. Escape closed every overlay tested.

Failures:

| Overlay | Trap | Focus restore | Engines |
| --- | --- | --- | --- |
| Command palette | No. After the option list, Tab left the dialog. | Escape returned focus to a control, not reliably the opener. Palette input has no accessible name (placeholder “Where to?” only). | All three |
| Mobile nav drawer | No. Focus moved to page content (`Mark read`, `Publish`, …). | Escape closed the drawer; focus did not return to “Open navigation”. | All three |
| Account menu | Menu opens; Escape closes. | Focus went to `body`. | All three |
| Standard dialogs on WebKit | Playwright Tab left the dialog (skip link, search, composer). | Restore often succeeded. | WebKit only in this harness; confirm in Safari. |

Likely files:

- `packages/ui/src/palette.tsx` — no `aria-label` on the combobox; no focus trap; no restore.
- `packages/ui/src/shell.tsx` — drawer is `role="dialog"` without the shared `useFocusTrap`.
- `packages/ui/src/overlays.tsx` — `Menu` does not restore focus on Escape.

These are small, local fixes. They are not implemented here.

### 4. Unnamed control

Command palette search: `input.palette__input` with `role="combobox"` and no accessible name. Found in all three browsers, both apps. File: `packages/ui/src/palette.tsx`.

---

## Per-route findings

Legend: **S** = axe serious/critical; **K** = keyboard/focus; **R** = responsive/overflow; **Z** = 200% zoom / 640 reflow; **M** = reduced motion; **SR** = automated roles/names.

### Client sign-in

- **S:** none.
- **Forms:** empty email and `not-an-email` blocked by native `required` / `type="email"` in all browsers. Token step reached via mail catcher.
- **SR:** `h1` “Sign in”; Work email and Token labelled; `lang="en"`. No skip link, no `main` (auth card layout).
- **R:** no overflow at 320–1920.

### Client Today

- **S:** notice meta contrast 4.33:1 when notices present (Firefox, WebKit). Chromium follow-up with 12 notices: no serious axe violations.
- **K:** skip link is the first Tab stop on Chromium and Firefox. Ctrl+K opens the palette.
- **Z:** CSS 200% zoom overflow 125–215px (Mark read / Open clipped). 640 reflow: no overflow.
- **R:** no page overflow at the five widths.
- **M:** Chromium/Firefox honour the reduce stylesheet. See reduced motion below.

### Client Inbox and conversation

- **S:** `.pane__body` not keyboard-focusable.
- **Forms:** “Start conversation” stays disabled while topic is empty.
- **K:** Inbox reachable from the rail; conversation composer named “Message”.
- Empty pane “Select a conversation” was not separately axe-scanned after a thread was open.

### Client Projects and project detail

- **S:** none on the list or on Atlas Design System (follow-up / Firefox / WebKit).
- **Forms:** Request changes reveals “What should change”; empty “Send to the studio” disabled.
- **K:** Tab reaches “Open project”; Firefox/WebKit Enter opened Atlas. Chromium main-pass Enter check recorded Today’s heading; follow-up click opened Atlas.

### Client Knowledge and article

- **S:** none on the index or “What a design token is”.
- **R:** 320 overflow **459px**; 390 overflow **389px**; 768 overflow **15px**. Offenders: `.knowledge__cats` / search, width ~769px. Category chips do not shrink; the row expands the page instead of scrolling inside the nav. Files: `apps/client/src/app.css` (`.knowledge`, `.knowledge__cats`).
- **Z:** 640 reflow overflow 143px on the knowledge view.

### Client Account

- **S:** Sign out button contrast 4.46:1; revoke confirm solid danger also flagged.
- **Dialogs:** Sign out? and Revoke this session? trap + restore on Chromium/Firefox.

### Studio sign-in

- **S:** none.
- **Forms:** empty/invalid email blocked.
- **SR:** `h1` “Studio sign in”; labelled fields.

### Studio Overview, Inbox, Clients, Projects, Delivery, Knowledge, Operations

- **S:** Inbox `.pane__body`; Clients/Delivery/Operations `.table-wrap` at 390.
- **R:** every studio view at 320 overflows **49px** (projects **76px** on Chromium/WebKit). Source at 320: `.topbar__account` / compact account menu extends to x=369. At 390 overflow is 7px; “Account actions” clips. At 768 overflow 3px on some tables. Org switcher `max-width: 130px` below 1024 is in `apps/studio/src/app.css`.
- **Z:** overview CSS zoom overflow 26px; 640 reflow mostly clean (3px on some tables).
- Studio project detail (Atlas): axe serious none on Chromium/Firefox/WebKit scans that ran. Record decision dialog axe clean on Chromium follow-up.

### Overlays (both apps)

- Palette group contrast; unnamed combobox; no trap.
- Drawer: no trap, no restore, contrast flags.
- Account menu danger contrast; focus lost to `body` after Escape.

---

## Keyboard-only

| Check | Chromium | Firefox | WebKit |
| --- | --- | --- | --- |
| First Tab is skip link | yes | yes | Follow-up first Tab did not land on skip (Playwright reported page text). Confirm in Safari. |
| Skip link present when signed in | yes | yes | yes |
| Rail nav by keyboard | yes | yes | Studio first-Tab after failed client journey was inconclusive |
| Ctrl+K palette | yes | yes | yes |
| Palette navigates | Knowledge / Delivery | same | Delivery |
| Open project by keyboard | follow-up click | Enter opened Atlas | Enter path not re-run |
| Mobile “Open navigation” | yes | yes | not re-run after client keyboard abort |

Tabs (`role="tab"`) are clickable; arrow-key tablist behaviour was not asserted.

Composer autofocuses on conversation open (`packages/ui/src/conversation.tsx`), which can move focus without a user request. Human check.

---

## Form validation

| Form | Result |
| --- | --- |
| Client / studio email | Empty and invalid values do not submit. |
| Token step | Reached; empty token not submitted in this sweep. |
| New conversation | Submit disabled until topic has text. |
| Request changes | Send disabled until the note is long enough (Firefox, WebKit, Chromium follow-up). |
| New project | Dialog opens; empty submit was not completed (no project created). |

Error text association (`aria-invalid`, live errors) was not exhaustively exercised. Native HTML5 validation messages need a human pass.

---

## Reduced motion

`packages/design-tokens/tokens.css` sets animation/transition duration to `0.01ms` under `prefers-reduced-motion: reduce`. Palette entrance is wrapped in `prefers-reduced-motion: no-preference`.

- Chromium and Firefox: no remaining durations above the harness threshold.
- WebKit with Playwright `reducedMotion: "reduce"`: `matchMedia` matched, but buttons still computed `transition-duration: 0.12s` (`--dur-1`). Confirm with macOS Reduce Motion in Safari.

`.pane__body { scroll-behavior: smooth }` is overridden by the reduce rule when it applies.

---

## 200% zoom and reflow

Two measurements:

1. **CSS `zoom: 2` on a 1280×800 viewport** — Today overflowed in all browsers; knowledge and some studio/project views also overflowed. CSS zoom is not identical to browser zoom.
2. **640 CSS px width** (200% of 1280) — Today reflowed without page overflow. Knowledge still overflowed 143px. Studio tables ~3px.

Widths 1280 and 1920: no page overflow on the main views scanned.

True browser zoom (Chrome/Firefox/Safari UI zoom to 200%) remains a human check.

---

## Responsive layouts

Navigation: “Open navigation” was visible below 1024; the rail was visible at 1280 and 1920.

Breakpoints in CSS: 1023px shell, 639px compact page heads.

Clear layout defects:

1. Client Knowledge at 320/390/768 — page-level horizontal scroll.
2. Studio top bar account control at 320/390 — page-level overflow / clipped account actions.
3. Studio data tables scroll horizontally inside `.table-wrap` (expected) but the wrap is not keyboard-focusable.

Client Today, Inbox, Projects, Account, and sign-in did not show page overflow at 320–1920 in this sweep.

---

## Screen-reader semantics (automated only)

Observed on signed-in shells:

- `html lang="en"`, document titles set.
- Skip link to `#main`; `main#main`; `nav` named Primary; `h1` per view.
- Icon buttons generally named (`Open navigation`, `Account actions`, `Close dialog`).
- Search fields named.
- Dialogs: `role="dialog"` `aria-modal="true"` with labelled titles, except the palette which uses `aria-label="Go to"` and an unnamed combobox.
- Inbox unread badge is inside the nav button name (`Inbox 2`), which is usable but verbose.

Not verified: live regions for SSE updates, toast announcement timing, reading order with VoiceOver/NVDA, rotor landmarks on auth pages.

---

## Small, safe bugs (do not implement here)

The lead owns UI changes and must screenshot first (`ui-guard`).

| Bug | Path |
| --- | --- |
| Palette combobox has no accessible name | `packages/ui/src/palette.tsx` |
| Palette has no focus trap or focus restore | `packages/ui/src/palette.tsx` |
| Nav drawer has no focus trap or restore | `packages/ui/src/shell.tsx` |
| Account menu Escape drops focus to `body` | `packages/ui/src/overlays.tsx` |
| Message pane scroller not keyboard accessible | `packages/ui/src/conversation.tsx`, `packages/ui/src/styles.css` |
| Table wrap scroller not keyboard accessible | `packages/ui/src/styles.css` (`.table-wrap`) |
| Danger text 4.46:1 | `packages/design-tokens/tokens.css` (`--coral`), `.btn--danger`, `.menu__item--danger` |
| `--ink-faint` on tinted notice/palette backgrounds | `tokens.css`, `.notice-list__meta`, `.palette__group` |
| Knowledge category row overflows small screens | `apps/client/src/app.css` |
| Studio top-bar account overflows 320/390 | `packages/ui/src/shell.tsx`, `packages/ui/src/styles.css` |

No large redesigns. Contrast and overflow fixes should keep the current visual design.

---

## Outstanding human checks

1. VoiceOver (Safari/WebKit) and NVDA or Narrator (Firefox/Chrome): sign-in, Today, inbox thread, project review, studio delivery, palette, drawer, dialogs.
2. Real Safari keyboard: skip link, dialog Tab trap, drawer trap. Playwright WebKit disagreed with Chromium/Firefox on trap results.
3. Browser zoom 200% and 400% in Chrome, Firefox, and Safari (not CSS zoom).
4. OS Reduce Motion in Safari vs the 120ms WebKit computed transitions.
5. Native file picker for document upload; handover confirm on a completed handover; **Submit new version** dialog.
6. HTML5 validation message announcement; token-step error for a bad token.
7. Tablist arrow keys; org switcher keyboard; account menu arrow keys (menu does implement arrows once open).
8. Whether drawer contrast failures are real paint or axe sampling during overlay.
9. Toast `role="status"` timing and whether errors that need action are only toasts.
10. Focus order through hidden-but-mounted views (`hidden` on inactive sections). Automated scans used the accessibility tree; a screen reader user should confirm inactive views stay unreachable.
11. 320px studio tables: can a keyboard user scroll the table and operate row actions.
12. High contrast / forced-colors mode (not in scope of this sweep).

---

## Evidence files

- Automated dump (ephemeral): `/tmp/a11y-mission-013-results.json`, `/tmp/a11y-mission-013-followup.json`, `/tmp/a11y-mission-013.log`
- Existing narrower checks: `tests/e2e/verification.spec.ts`

No pull request. No commit. Running apps were left up.
