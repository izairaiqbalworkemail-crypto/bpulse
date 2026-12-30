# Cleanup and Start

[Watch the 25-second browser recording](studio-tour.mp4) · [Cleanup on localhost](http://localhost:3001/vibe-code-cleanup) · [Start on localhost](http://localhost:3001/start)

| Screen | Desktop, 1440 px | Phone, 390 px |
| --- | --- | --- |
| Cleanup opening | [Desktop](service-1440-top.png) | [Phone](service-390-top.png) |
| Full Cleanup page | [Desktop](service-1440.png) | [Phone](service-390.png) |
| Project brief | [Desktop](start-1440-top.png) | [Phone](start-390-top.png) |
| Full Start page | [Desktop](start-1440.png) | [Phone](start-390.png) |

The six cables follow one repair in the [sample shop](../mission-016/invoice-demo/README.md). A customer pays $110 and still owes $2 on the invoice. The invoice taxed the order before applying the discount. Replacing its five lines with the shared checkout calculation fixes both failing tests. The other five examples, the release comparison and the [sample report and repair log](report.png) are illustrative.

The free review goes straight to the enquiry form. Visitors can still make a launch checklist, compare five service options, choose a package and decide whether to share the checklist or request a workspace. On Start, visitors can fill in the six questions, edit individual answers on the brief, save a copy or go straight to review after entering a goal. The existing matching, price and submission rules remain in place.

## Local verification

- Production build passed with 291 static pages. TypeScript, ESLint on the changed site files and all 484 tests in 73 files passed.
- Chromium loaded the 138 public sitemap routes at 1440 and 390 px. Every route returned HTTP 200 with one H1, no horizontal document overflow and no uncaught page errors.
- Checked both routes in Chromium, Firefox and WebKit at 320, 390, 430, 768, 1024, 1440 and 1920 px. Reviewed motion, reduced motion, keyboard controls, referral links and direct contact with JavaScript off. Axe reported no violations in the tested main content, including the expanded code example, completed checklist, enquiry error and brief review.
- Compared the downloaded ZIP and patch with the local files. Running the sample tests reproduced two failures before the change and four passes afterward.
- Submitted both forms to isolated PostgreSQL with email off. Checked validation, retry, consent, saved records and confirmation routes. Verified optional workspace creation and checklist sharing on Cleanup, then draft recovery, edits and the downloaded brief on Start.
- The local recovery branch is `checkpoint/before-service-and-start` at `991417c`. No deployment, production data changes or live email tests were performed.
