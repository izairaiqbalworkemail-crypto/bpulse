---
name: ui-guard
description: Required before ANY change to a page, component, style, layout, navigation or copy in this project. Use it whenever asked to build a feature, redesign, restyle, fix UI, add a section or a page, or "improve" anything a visitor sees. It makes you capture the current UI first, improve what exists instead of replacing it, and prove with screenshots that nothing got worse.
---

# UI guard: improve what exists, never replace it with something plainer

The owner approved the current design after many rejected attempts. Your job is to build on it.

## 1. Before you touch anything

1. Read `docs/PULSE_CURRENT_STATE.md`, section 0 first. It maps every route to its component folder and lists what the owner rejected.
2. Read `AGENTS.md` (this Next.js version differs from the one you know; check `node_modules/next/dist/docs/` before writing Next code).
3. Take BEFORE screenshots of every page you will affect, full page, at 1440 and 390 wide, into `docs/screenshots/<task>/before/`. Scroll the page first so scroll reveals fire. Look at them.
4. Open the homepage (`/`, code in `src/components/pulse/landing2/`). It is the visual reference for the whole site.

## 2. Hard rules

- Never delete, replace or rewrite a working page, section or component in order to add a feature. Extend it. If something truly must be removed, say what and why and get the owner's yes first.
- Never swap an existing designed section for a plainer one (text rows, default cards, a generic hero). If your result looks more basic than the BEFORE screenshot, it is wrong.
- Few words, rich components. Data goes into designed components (tiles, covers, portraits, tickets, rails, coded diagrams), not paragraphs or rows of text. One idea per section, 3 or 4 items visible, the rest behind "Show all".
- Stay in the system: Geist, cloud `#F8F9FC`, graphite type, Pulse Blue `#3545EE`, mist, mint and coral accents, radii 10/16/24, one ease. Do not re-theme. Do not bring back anything on the rejected list in the state document.
- Reuse before you create: `landing2`, `work2`, `caps2`, `people2`, `about2`, `start2`, `pricing2`, `engage2`, `discover`, `nav`. Match their patterns.
- Motion: transform and opacity only, complete under `prefers-reduced-motion`, and content must be visible without JavaScript.
- Data comes from `src/content/knowledge.ts`, `ladder.ts`, `launch-offer.ts` and `seo-copy.ts`. Type no price or count by hand.
- Honesty: engineering studies are labelled as studies and are not client deliveries. No invented reviews, ratings, clients, results or awards. Add nothing to a person's record. No form success unless the real request succeeded.
- Risky or large redesigns are built at `/preview/<route>` first and promoted only after the owner approves.
- Keep the tree working at every step: create a component before importing it, and keep `npx tsc --noEmit -p .` clean.

## 3. After the change

1. Take AFTER screenshots of the same pages at 1440 and 390 into `docs/screenshots/<task>/after/` and compare them with BEFORE, side by side. Everything that worked before must still be there and look at least as good.
2. Check: no horizontal overflow at 390, no console errors, internal links resolve, existing query links and anchors still work.
3. Run `npx tsc --noEmit -p .`, `npx eslint src` and `npx vitest run`.
4. Update `docs/PULSE_CURRENT_STATE.md` section 0 if routes, folders or content rules changed.
5. Report to the owner: what changed, the before and after screenshot paths, what you verified and what you did not.

## 4. Git

Work on a branch and open a pull request into `main`. Do not push to `main` directly, and commit only when the owner asks.
