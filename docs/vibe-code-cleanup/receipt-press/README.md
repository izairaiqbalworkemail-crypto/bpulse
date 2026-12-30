# Vibe Code Cleanup · The $2 bug

[Watch the 20-second recording](walkthrough.mp4) · [Homepage desktop](homepage-desktop.png) · [Homepage mobile](homepage-mobile.png) · [Lab desktop](lab-desktop.png) · [Lab mobile](lab-mobile.png)

The new homepage section follows the existing written review. Press **Print original** to reproduce the [extra $2 balance](original-invoice.png), then **Print fix** to clear it. **See the $2 fix** opens the service’s Cleanup Lab. Its [corrected invoice](corrected-invoice.png) and [engineering notes](engineering-notes.png) use the sample shop’s recorded amounts, two browser captures and test results. The other five walkthroughs use illustrative diagrams. The sample app, Git history and [reproduction instructions](../mission-016/invoice-demo/README.md) are unchanged.

## Local verification

- Production build passed with 291 static pages. TypeScript, lint on changed site files and 484 tests across 73 files passed. No dependency or backend changes in this redesign.
- Chromium loaded all 138 public sitemap pages at 1440 and 390 px. Each loaded with HTTP 200, one H1, no horizontal document overflow and no uncaught page errors. Visually checked 13 main page openings at both sizes. Authenticated pages and live delivery were outside the review.
- Chromium, Firefox and WebKit covered the homepage, Cleanup and matcher at seven widths from 320 to 1920 px. Checked printer animation, keyboard use, reduced motion, six Lab examples and byte-for-byte downloads of the sample ZIP and patch. Desktop and phone enquiries passed against isolated PostgreSQL with email disabled.
- Axe found no violations in the tested homepage section or expanded Lab. Existing navigation logo naming and matcher breadcrumb contrast findings remain outside the redesigned section.
- Four browser reviews refined the printer mechanics and paper edge, adjusted the type and stamp, condensed mobile actions and moved the fix control beside the evidence on small screens. Real-world performance remains unmeasured.

The pre-redesign snapshot is on local branch `checkpoint/before-cleanup-art-direction` at `e5aeba8`. No deployment was made.

## Visual research

Reviewed 228 public previews across [Awwwards](https://www.awwwards.com/websites/sites_of_the_day/), [Godly](https://godly.website/) and [CSS Design Awards](https://www.cssdesignawards.com/wotd-award-winners). The most useful pattern was a single object that explains the product through interaction. Editorial pacing and type research included [SiteInspire](https://www.siteinspire.com/websites/category/editorial), [Readymag](https://blog.readymag.com/websites-of-the-year-2023-winners/), [Land-book](https://land-book.com/motion), [Instrument](https://www.instrument.com/work) and [Studio Freight](https://www.studiofreight.com/). The printer is original HTML, CSS and SVG. No gallery imagery ships with the site.
