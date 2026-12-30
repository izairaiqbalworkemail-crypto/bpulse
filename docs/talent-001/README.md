# Careers at Breakthrough Pulse

[Desktop](desktop.jpg) · [Mobile](mobile.jpg) · [Browser walkthrough](walkthrough.mp4)

The careers page shows current openings, location and pay directly after the introduction. Flip the [studio pass](pass.jpg) for hiring facts or [tap it on mobile](mobile-pass.jpg). Choose a product to see a capture from its public site. The directory shows each person’s relationship to the studio. The hiring guide combines the five gates and the initial application in a single timeline.

## Walk through the work

| Visit | Evidence |
| --- | --- |
| Find an opening and check the pay | [Desktop openings](roles-list.jpg) · [Mobile openings](openings.jpg) · [Role](role.jpg) · [Mobile role](mobile-role.jpg) |
| Explore the work and meet the people | [Products and engineering](culture.jpg) · [Profiles](profiles.jpg) |
| Understand the process and apply | [Hiring](process.jpg) · [Application](apply.jpg) · [Confirmation](confirmation.jpg) |
| Verify a private link and complete the diagnostic | [Access](access.jpg) · [Candidate portal](portal.jpg) · [Diagnostic](diagnostic.jpg) |
| Assign, review and decide | [Studio](board.jpg) · [Mobile desk](studio-mobile.jpg) · [Independent review](reviewer.jpg) · [Offer](offer.jpg) |
| Start after acceptance | [Onboarding](onboard.jpg) |

The original audit compared [the public site](https://www.bpulse.dev/careers) with the existing Next.js routes, role configuration, database migrations, status links, assessments, submissions and staff permissions. The Forward-Deployed Engineer opening retains USD 2,600–3,600 per month. QA Engineer retains USD 1,800–2,400 and remains planned. Production records were never queried or modified. All private screens, mailboxes, workload totals, offers and candidate activity in this folder use synthetic local data.

## Verification

- The isolated Next.js 16.5.3 production build, TypeScript and scoped ESLint passed. Vitest passed 405 tests and skipped 92. A separate run with local database integration enabled passed 12 careers and mail tests, including tests shared with the main suite. The local migration used the existing PostgreSQL schema.
- [Browser results](matrix.json) cover Chromium, Firefox and WebKit at 320, 390, 430, 768, 1024, 1440 and 1920 pixels. Twelve views include the directory, open and planned roles, access, Studio, role editor, candidate file, onboarding, diagnostic, offer, peer review and receipt. Automated checks cover HTTP status, horizontal overflow, headings, image errors, indexing directives and selected keyboard interactions. Public pages used a production build over local HTTPS. Authenticated work and fixture submissions used an isolated development server. All 252 combinations passed. One earlier Firefox run sampled Studio before its robots meta tag appeared. The final check waited for the tag and verified the noindex HTTP header in all three engines. Separate interactions covered role selection, pass rotation, product switching, the profile carousel, keyboard focus and playback controls. The pass was also checked on all three engines at seven widths from 320 to 740 pixels.
- [Synthetic journey](journey.json) covers discovery, a restored draft, a saved application, verified access, diagnostic, interview and rescheduling, paid sample, two independent reviewers, offer acceptance, onboarding acknowledgement and supervised work. Browser actions and direct authenticated requests exercised the same handlers. The scripted 390px run found the role in 0.38 seconds and reached confirmation in 4.52 seconds from the automated scroll to the openings. Those are automation timings. Human completion time, satisfaction and field INP remain unmeasured.
- [Additional cases](additional.json) cover publication permissions, paused and closed intake controls, assignment, cross-application isolation, rejection, withdrawal, retention and erasure. The main journey also checked receipt visibility after a rapid submission of a restored draft and challenged link replay, expiry, unauthorized access, stage skipping, duplicate votes, sign-out, an unsafe URL and a failed provider. Mail went only to a loopback simulator. Signed webhook tests used local fixtures.
- Earlier [backend burst tests](scale.json) used 10,067 synthetic applications, 160 paginated reads and 160 writes. Sixteen concurrent submissions for one address produced one record. A [two-minute run](steady.json) sustained two Studio reads and four unique applications per second. All 720 requests succeeded. Read and write p95s were 519 and 462 ms respectively. All 480 receipts reached simulated provider acceptance. The local dev server shared the machine with other checks, used two DB connections and bypassed Upstash. Real provider throughput and production capacity remain unverified.

| Mobile Lighthouse 12.8.2 | Performance | Accessibility | SEO | LCP | CLS |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Careers](perf.json) | 93 | 100 | 100 | 3.2 s | 0 |
| [Role](roleperf.json) | 93 | 100 | 100 | 3.2 s | 0 |

These are simulated mobile runs against the final local production build. Performance and LCP missed the 95 and 2.5 s targets. During development the landing page varied from 89 to 93 on performance. The reports flag shared CSS and JavaScript, and image sizing on the directory. Repeat on staging with production caching and consent settings.

## Before release

1. Obtain release approval. Verify the live role IDs, pay, dates and status with the hiring owner. Rehearse backup and restore and run `pnpm db:migrate` with the approved database configuration before enabling the new handlers. Review `drizzle/0022_careers.sql` and the timing of index creation on existing tables. Keep historical duplicates and their event trails. Check a sanitized legacy application, assessment and in-progress gate on staging. Legacy status and diagnostic pages now route to email verification. Old links alone grant no access.
2. Set `STUDIO_AUTH_SECRET` and restrict `CAREERS_OWNERS`, `CAREERS_RECRUITERS` and `CAREERS_REVIEWERS` to approved members of `STUDIO_ADMIN_ALLOWLIST`. Empty groups deny access. Owners can recruit. Reviewers must be separate from recruiters and owners. Existing Studio permissions outside hiring still apply. Do not grant general Studio access to outside peers for this purpose. Prepare two eligible reviewers and a human-redacted work sample before review.
3. Verify Upstash, `RESEND_API_KEY`, `RESEND_FROM`, `RESEND_WEBHOOK_SECRET`, the signed Resend endpoint and the monitored HR mailbox. Disable rewriting and tracking of private links. Configure `CRON_SECRET`. Each hiring action starts delivery immediately after the response and picks up due retries. Vercel also runs a daily retry and expired-session cleanup during the 07:00 UTC hour. Without new activity, a failed message may wait until that run. Verify a real staging delivery and failure with authorized test addresses. Check queue age, retry volume and the provider's limits before public intake. Provider acceptance alone never establishes delivery.
4. Approve communication text, response capacity, alternative assessment procedures and retention rules. No one-business-day commitment is published. Review requests individually, including backups, external copies and legacy records. Access links work once for 15 minutes. Private sessions expire after an hour. Application drafts are tab-local and expire after an hour. Only links are collected for work examples.
5. Confirm the original publication date, eligible country, employment type, hours and level in Studio. JobPosting is withheld from incomplete roles, the directory and inactive openings. The supported structured-data path requires a fully remote role with a confirmed country and a parseable USD monthly range. Verify the approved listing in Google's testing tools.
6. Hiring staff must authorize sanitized assessments and arrange paid sample settlement regardless of the decision. Studio records payment evidence. No funds are transferred. Before supervised client work, the owner must confirm compensation, engagement status, permitted client scope and evaluation workload in a signed agreement. The software records that confirmation and requires acceptance, a published plan and the agreed start date. Authorized systems retain contracts, access provisioning and sensitive documents. Kept retains execution and assignments. No employee account is created automatically.

No deployment, outbound candidate emails, new paid infrastructure or migration to bpulse-platform was performed.

## Growth proposal for owner review

An early-career contributor can **learn** by reproducing a failure and **contribute** a regression test. An independent specialist or product engineer can **own** a release and its handover. A technical lead can **lead** a review, a principal specialist can **teach** the reasoning behind the decision, and product or engineering leadership can **build** the next practice or product. This proposal carries no promotion, compensation or mentoring commitment.

## Design and references

The page uses the current site’s Geist typography, cloud background, blue and coral headline treatment and rounded controls. Browser comparisons included the homepage, Products, Work, About, People, Services, Pricing and How it works. The studio pass is a new interactive design for the careers page. Its reverse shows the existing hiring rules. All four product captures come from the public product registry. Team photography comes from the approved specialist directory.

- Role discovery and process clarity drew on [Linear](https://linear.app/careers), [Stripe](https://stripe.com/jobs), [Figma](https://www.figma.com/careers/), [Vercel](https://vercel.com/careers), [PostHog](https://posthog.com/careers), [GitLab](https://about.gitlab.com/jobs/), [Notion](https://www.notion.com/careers), [Apple](https://www.apple.com/careers/us/) and [Anthropic](https://www.anthropic.com/careers).
- Other references reviewed during exploration included [Instrument](https://www.instrument.com/careers), [Pentagram](https://www.pentagram.com/work), [COLLINS](https://www.wearecollins.com/work/), [Magnum Photos](https://www.magnumphotos.com/) and [MoMA Magazine](https://www.moma.org/magazine/). [D&AD's Recruitment Race](https://www.dandad.org/work/d-ad-awards-archive/recruitment-race) was also reviewed.
- Gallery research included [Awwwards typography](https://www.awwwards.com/websites/typography/), [minimal sites](https://www.awwwards.com/websites/minimal/), [CSS Design Awards](https://www.cssdesignawards.com/) and [Siteinspire](https://www.siteinspire.com/). Some galleries and interactive sites were only partially accessible. No independently verified count of hundreds of examples is claimed.
- Implementation references included [Google's job posting requirements](https://developers.google.com/search/docs/appearance/structured-data/job-posting), [OWASP's recovery guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) and [Resend event types](https://resend.com/docs/webhooks/event-types).

## Local recovery points

| Scope | Git commit |
| --- | --- |
| Starting HEAD | `3c9705142cd17c17a90aa96fddf86a4613bdacb9` |
| Original working files, saved on `talent-001/original-worktree` | `dba0651dc0d6938dd1f7f783712670eab1101db9` |
| Roles and durable intake, superseded visual design | `8116d28d82c7aa4c35469a8823f9b855d57bf9ec` |
| Candidate access and mail | `d87626d5e835fb80f0b28fe9d7d818d038c9120e` |
| Recruitment Studio | `64aca23e16151112b9a98f403313fe31c279a883` |
| Offer acceptance and onboarding | `fa46621d34207385ecbefc009dbe238709fd19a5` |
| Superseded photo layout | `b4578996b9dd55606551506d9fde4aaaf77c72b3` |
| Restored original careers layout | `24897fcfa9c5ba979d948d2c6bdf31c6dc4f42ba` |

Find the current design checkpoint with `git log -1 --diff-filter=A --format=%H -- src/components/pulse/careers5/StudioPass.tsx`. Reverting application code leaves database migrations in place.
