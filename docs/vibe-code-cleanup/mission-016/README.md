# Vibe Code Cleanup review

30 December 2026 · Local candidate · [Public route](https://www.bpulse.dev/vibe-code-cleanup)

The recovery branch `checkpoint/mission016-before-cleanup` points to the clean starting commit `372a122c52794c9f1aba4c021287b8d19c6cf3a8`. The public page returned HTTP 200 with the previous title and opening. The screenshots below compare local renders at that commit and with this change.

| View | Desktop, 1440 px | Phone, 390 px |
| --- | --- | --- |
| Service opening before | [Desktop](before-1440-opening.png) | [Phone](before-390-opening.png) |
| Service opening after | [Desktop](after-1440-opening.png) | [Phone](after-390-opening.png) |
| Homepage Cleanup section | [Desktop](after-1440-home.png) | [Phone](after-390-home.png) |
| Cleanup Lab | [Desktop](after-1440-lab.png) | [Phone](after-390-lab.png) |
| Launch Check tool picker | [Desktop](after-1440-launch.png) | [Phone](after-390-launch.png) |
| Launch Check result | [Desktop](result-1440.png) | [Phone](result-390.png) |
| Cleanup pricing | [Desktop](after-1440-pricing.png) | [Phone](after-390-pricing.png) |

Watch the [24-second browser recording](cleanup-demo.mp4) or open the [Git diff and expanded tests](invoice-review.png). Also reviewed the [process timeline](after-1440-process.png) and [social image](og.png). Section captures use extra viewport height where needed so the site header stays clear of the content.

## What changed

The existing Cleanup section follows the original written-review hero. The phone review bar stays out of the way while that section is visible. The interactive inspection straightens one cable at each step in a sample invoice review. Visitors can pause, step through the review or replay it, then inspect code changes in the Lab.

The Cleanup page and the homepage section share a moving row of [15 tools](providers.png). Visitors can pause the row or expand it. Reduced motion shows a static grid and changes the cable positions without tweening. The [same list](../../../src/content/cleanup-tools.ts) supplies the Launch Check, search terms and project matcher. The provider names identify tools used to build an app. The site does not connect to those accounts. Additional marks come from [Lobe Icons](https://github.com/lobehub/lobe-icons/tree/c71762f85b4eb965f369de91a1063cd5cebbd623) under the [included MIT license](../../../public/brands/lobe-icons-LICENSE.txt).

The existing draggable release comparison now accompanies the engineering process.

[People In Tech](https://www.peopleintech.io/vibe-code-cleanup) emphasizes what to keep and quotes by email. [Offside](https://offsidecreative.co/services/vibe-code-cleanup) explains launch risks and quotes after an audit. These examples informed the distinction between the free review, a scoped audit and paid repairs. No traffic or keyword-volume estimates were used.

[Cleanup pricing](../../../src/content/cleanup.ts) supplies the homepage AI-built option, five service scopes, budget bands, recommendations, enquiry selection and service schema. The three paid starting amounts are USD 750, 3,500 and 5,500. The initial written review is free and enterprise work requires a custom scope. The general pricing ladder, monthly terms, checkout and signed agreements are unchanged. Owner review is still needed before publication. No capacity, staffing cost or margin was assumed.

## Reproduce the invoice fix

The first Lab example uses a small [sample shop](invoice-demo/) and synthetic orders. The other five examples are illustrative code walkthroughs. In the sample, checkout taxes the discounted price. The invoice originally taxed the full amount. Reusing the checkout calculation removed five lines and added one re-export. Only `invoice.mjs` changed between these two local commits.

| Browser capture | Local commit | Paid | Invoiced | Balance | Pricing tests |
| --- | --- | --- | --- | --- | --- |
| [Before](../../../public/cleanup-lab/before.png) | `771950c` | $110 | $112 | $2 | 2 of 4 passed |
| [After](../../../public/cleanup-lab/after.png) | `242d2f4` | $110 | $110 | $0 | 4 of 4 passed |

The [ZIP](../../../public/cleanup-lab/invoice-demo.zip) contains both versions, the Git bundle, a [patch](../../../public/cleanup-lab/invoice.patch) and [instructions](invoice-demo/README.md). The browser downloads were checked byte for byte. Cloning the downloaded bundle reproduced both sets of files, the patch and the test results. The two failures in the earlier revision are deliberate reproductions of the discount bug.

To regenerate the evidence from the site root with Git, zip, Node.js and the platform's Playwright Chromium installed, run `node docs/vibe-code-cleanup/mission-016/invoice-demo/capture.mjs`. It creates a disposable Git repository, runs both test suites, serves both versions on loopback and captures the rendered receipts at twice their display resolution. It updates the public Lab files and [review data](../../../src/app/vibe-code-cleanup/invoice-review.json). No GitHub account or customer code is involved.

## Route verification

The first three rows cover Chromium, Firefox and WebKit at 320, 390, 430, 768, 1024, 1440 and 1920 px. Each render returned HTTP 200 with one H1 and no document-level horizontal overflow. The existing comparison graphic has a decorative dotted backdrop extending 19 px past the figure within its gutter.

| Route | Checks | Result |
| --- | --- | --- |
| `/` | Cleanup layout, inspection, Lab link and AI-built price picker | Passed |
| `/vibe-code-cleanup` | Six examples at every width, controls, conditional pricing, keyboard and reduced motion | Passed |
| `/match` | Direct link and a synthetic OpenCode match result leading to the assessment | Passed |
| `/api/contact` and `/thank-you` | Desktop and phone submissions to isolated PostgreSQL with and without opt-in | Passed |
| `/services`, `/pricing` | Existing Cleanup links in Chromium | Passed |
| `/work`, `/lab`, `/work/{tenant-isolation,relay,breakthrough-pulse}` | Loaded in Chromium | Passed |
| `/products` and `/products/{relay,kept,clipdesk,perkly}` | Loaded in Chromium | Passed |
| `/team`, `/team/{aneeb,fizza,zaira}`, `/legal/data` | Loaded in Chromium | Passed |
| `/sitemap.xml`, `/search-index.json`, `/vibe-code-cleanup/opengraph-image` | Canonical entry, search terms, rendered image and five matching service offers | Passed |

In all three engines the logos moved, paused via keyboard and stopped under reduced motion. The first cable passed through an intermediate path length before reaching its straight position. Every tool remained selected after going forward and back on a 320 px screen.

The detailed Chromium walkthrough covered all 18 example and view combinations, inspection playback, a keyboard step, the release slider using Home and End, report and checklist downloads, milestone changes, multiple tools, mutually exclusive uncertainty, back navigation, package selection and a simulated rate-limit retry with the same request ID.

The two browser submissions used synthetic addresses with email delivery disabled. The email-only submission had no client, sync entry or invitation. The opted-in submission had all three. The browser never requested the supplied URLs. Only checked assessment sharing sent the answers and recommendation. The retry reached the existing receipt flow. Real email delivery, authenticated visual review and production writes were outside this check.

This change adds no CRM, migration, repository scanner, AI inference or project synchronization path. A future per-finding workflow would need a project-scoped finding ID, authorized owner, priority, decision, evidence reference, acceptance status and publication permission. Those records would belong to the existing delivery system. The current examples contain synthetic data.

## Quality checks

The production Webpack build generated 291 static pages using cached font files. TypeScript, ESLint on changed site files and the full Vitest run with database integration enabled passed. The suite ran 484 tests across 73 files. The development checks used a temporary migrated PostgreSQL cluster, local rate limiting and disabled email.

A local production preview used test-only mail and Redis settings. The page, both screenshots, patch and ZIP returned HTTP 200. All four assets matched their source files byte for byte. Chromium also passed the provider motion, tool selection and expanded Git review checks against that build.

Axe at 390 and 1440 px found no violations in the expanded Git review, the homepage Cleanup section or the service content with the assessment complete and the URL error displayed. A whole-page scan flagged the existing navigation logo’s accessible name. The matcher opening also flagged the existing Home breadcrumb contrast at 4.34 to 1. The shared logo and breadcrumb remain unchanged. These checks do not establish full accessibility conformance.

Median of three unthrottled local Chromium reloads per size, with reduced motion, the same fonts and external requests blocked.

| Size | LCP before | LCP after | CLS before | CLS after |
| --- | --- | --- | --- | --- |
| 1440 × 940 | 184 ms | 168 ms | 0.0136 | 0.0027 |
| 390 × 844 | 116 ms | 128 ms | 0.0073 | 0.0018 |

Decoded development HTML grew from 127,392 to 178,314 bytes. The small mobile LCP increase is within the observed run-to-run variation. Field INP, production performance and Lighthouse scores remain unmeasured. No deployment was performed.
