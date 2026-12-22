# bpulse — current state

**For the next agent.** Read this instead of re-deriving the repository. Updated 23 Dec 2026.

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

## 2. Shared building blocks

| Piece | File | Notes |
|---|---|---|
| Project cover | `components/pulse/Poster.tsx` | One original vector drawing per client project (all nine). Fills its parent. |
| Faces | `components/pulse/Faces.tsx` | The people credited on a project. |
| Portrait | `components/pulse/Portrait.tsx` | Real photo framed on the face, or initials. |
| Reveal | `components/pulse/InView.tsx` | Clips an inner `.bp-mask`, never the observed element. |
| Credits | `content/credits.ts` | A person is credited only where their own profile names the client. |
| Capabilities | `content/capabilities.ts` | Five needs → people, evidence, ladder offer. |
| Expertise explorer | `components/pulse/Explorer.tsx` + `app/pulse-explorer.css` | Needs · engineers · work as one graph with drawn connections. Used on `/` and `/missions`. |
| Navigation / footer | `primitives/Masthead.tsx`, `Footer.tsx` | Work · People · Capabilities (`/missions`) · Products, **Start a project**, full menu. |

---

## 3. Pages and where their code lives

Each area has its own stylesheet (imported by its routes) and component folder.

| Route(s) | Stylesheet | Components |
|---|---|---|
| `/` | `pulse.css` | `components/pulse/{Hero,Work,People,Capabilities,Path,Enquiry}.tsx` |
| `/work`, `/work/[slug]` | `pulse-work.css` | `pulse/work/` (filters: `facets.ts`, `Catalog.tsx`) |
| `/team`, `/team/[slug]` | `pulse-people.css` | `pulse/people/` (`expertise.ts`, `Directory.tsx`, `Profile.tsx`) |
| `/missions` | `pulse-caps.css` + explorer | `pulse/caps/` |
| `/missions/[slug]` | `pulse-mission.css` | `pulse/mission/` |
| `/products` | `pulse-products.css` | `pulse/products/` |
| `/contact` | `pulse-contact.css` | `pulse/contact/` |
| `/about` | `pulse-about.css` | `pulse/about/` |
| `/standard` | `pulse-standard.css` | `pulse/standard/` |
| `/start` | `pulse-start.css` | `components/start/MissionBuilder.tsx` (logic untouched) |
| `/pricing`, `/how-it-works`, `/read`, `/check`, `/session`, `/first-slice`, `/second-chair`, `/match` | `pulse-engage.css` | `pulse/engage/` |
| `/lab`, `/security`, `/notices`, `/legal*`, `/careers`, 404, error | `pulse-caps.css`, `pulse-studio.css` | `pulse/caps/`, `pulse/studio/` |

---

## 4. Verification (run 23 Dec 2026, after all page work)

| Check | Result |
|---|---|
| `npx tsc --noEmit` | clean |
| `npx vitest run` | 165 passed / 0 failed (21 files) |
| `npx next build` | passes |
| Dev server | `http://localhost:3210` |

Screenshots (individual desktop and mobile files per page, plus interaction states):
`docs/screenshots/platform-2026-12-23/`.

**Not exercised:** any real form submission (homepage enquiry, `/contact`, `/start`, offer
forms). They post to the existing endpoints; a real send may email the studio. Success and
failure states on `/contact` were captured against a mocked response only.

---

## 5. Open items (genuine)

1. **The database is unreachable** (unchanged). `/careers` and `/admin` fail at runtime;
   intake degrades to the local store.
2. **Portrait quality is uneven.** `aneeb.jpg` and `hamza.jpg` are 400px; Zaira, Mehak and
   Mazar have no published photo (`public/team/mazar.jpg` has an "#OPENTOWORK" frame and is
   not used). One portrait session would lift every page that shows people.
3. **No authentic imagery for Relay or Clipdesk.** `/products` uses original identity
   artwork, not interfaces.
4. **Rescue-leaning copy still lives in content**: goal chips on `/start` ("Ship what is
   stuck"), mission headlines, some beliefs on `/about`, "Stalled" on case pages.
5. **`/contact` behaviour changes:** consent is now required; the stage answer is posted as
   `state`, so the studio notification email shows that raw key unless `src/lib/email.ts`
   gets a label.
6. **`/about` cites DeepIDV's 211-country figure** inside a belief (from `beliefs.ts`);
   FOUNDER-CONFIRM.md keeps DeepIDV figures to its own case page.
7. **Legal register ships as `draft`** (unchanged).
8. **Legacy CSS.** `globals.css` still holds many rules for components that no longer exist.
   The unused components and images themselves were removed on 23 Dec 2026; a local-only
   branch, `backup/pre-cleanup-2026-12-23`, holds the state before that cleanup.
9. `components/home/Where.tsx` is unused by any page but is read by `content/funnel.test.ts`.
