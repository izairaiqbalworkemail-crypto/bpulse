> [Current Cleanup and Start pages, screenshots and walkthrough](studio-pages/README.md) · [Homepage printer](receipt-press/README.md) · [Mission 016 review](mission-016/README.md). The original campaign review follows.

# Vibe Code Cleanup · design review

[Open the local campaign](http://127.0.0.1:3341/vibe-code-cleanup) · [Homepage](http://127.0.0.1:3341/) · 30 December 2026

| Review | Desktop · 1440 px | Mobile · 390 px |
| --- | --- | --- |
| Full campaign | [Desktop](screenshots/desktop.png) | [Mobile](screenshots/mobile.png) |
| Release monitor | [Desktop](screenshots/desktop-hero.png) | [Mobile](screenshots/mobile-hero.png) |
| Audit after repair | [Desktop](screenshots/desktop-audit.png) | [Mobile](screenshots/mobile-audit.png) |
| Launch checklist | [Desktop](screenshots/desktop-results.png) | [Mobile](screenshots/mobile-results.png) |
| Homepage campaign | [Desktop](screenshots/desktop-home.png) | [Mobile](screenshots/mobile-home.png) |

## What founders need to decide

[Cast & Ship](https://castandship.com/services/vibe-code-rescue/) leads with an audit and scoped repairs. [MEV](https://mev.com/services/vibe-code-to-production) emphasises continuing to build while engineers prepare the release. A [Lovable community discussion](https://www.reddit.com/r/lovable/comments/1xnsv3a/what_i_check_before_launching_a_lovable_app_to/) asks what to check before inviting users. These sources suggest three search intents — a pre-launch checklist, an AI code review and help getting an existing prototype into production. This is qualitative research. No keyword-volume estimates were used.

## Design choices

- Keep the homepage’s free review first. The new section follows it and uses the same Geist type, Pulse Blue, graphite and mint as the service page. The draggable monitor compares two synthetic builds on a common latency scale. Playback is optional, with keyboard control and reduced motion.
- Let founders follow one invoicing example from a failed export through a code change, an illustrative report and a workspace update. The evidence section separately identifies the Lovable engineering study, Relay and the studio website. The [proof lab](http://127.0.0.1:3341/lab) runs the existing phrase matcher on sample text. None of these is presented as a cleanup customer result.
- Give visitors an editable, downloadable checklist immediately. The four answers stay in memory until visitors explicitly include them in an enquiry. The free Launch Check and paid repository review are separate. Four starting options use the pricing page’s registry and active offer. The pricing page contains the full list.
- Use the existing project enquiry, receipt and email flow. Saving a note and replying by email requires consent. Workspace access has a separate unchecked box. An omitted or declined workspace choice skips account creation, sync and sign-in links for this campaign.
- Add the route to Services, the project matcher, pricing, rescue and launch content, site search and the sitemap. The canonical URL, social card and WebPage and Service data use the existing SEO helpers. [Lobe Icons](https://github.com/lobehub/lobe-icons) supplied the local Cursor, Replit and v0 marks under its [MIT licence](../../public/brands/lobe-icons-LICENSE.txt).

## Local verification

The production build, type check and lint on changed files passed. Vitest passed 376 tests and skipped 91, including database integration suites. Desktop and mobile Chromium checks covered playback, all six before/after pairs, assessment navigation, both downloads, milestone changes, retry and both workspace choices. Screens were inspected at 1440 and 390 px with layout checks from 320 to 1920 px. Axe reported no violations on the initial desktop and mobile campaign. Automated scans do not establish full accessibility conformance.

Browser tests intercepted intake, receipt and conversion calls. Unit tests exercised the handler with database and mail doubles. No live enquiry, invitation or production write was used for testing. No database, infrastructure or deployment was added. The form itself remains connected to the configured intake.

To reopen the local preview from the repository root, run `NEXT_DIST_DIR=.next-e2e pnpm dev --webpack --hostname 127.0.0.1 --port 3341`.
