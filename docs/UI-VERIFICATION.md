# Mission 008 verification

29 December 2026 · Synthetic client and studio accounts · Local HTTPS production build

[Desktop sheet](screenshots/mission-008/contact-1440.jpg) · [Phone sheet](screenshots/mission-008/contact-390.jpg) · [Chromium results](screenshots/mission-008/after/results.json) · [Firefox and WebKit results](screenshots/mission-008/cross/results.json)

## Checks

| Check | Result |
| --- | --- |
| Vitest with isolated PostgreSQL | 452 passed in 68 files |
| IndexNow | 5 passed |
| ESLint, TypeScript, Next production build | Passed, 276 static pages |
| Chromium | 369 layouts across 41 views at 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920px |
| Firefox and WebKit | 82 each at 390 and 1440px |
| Layout failures | 0 of 533 |
| axe-core | 41 Chromium page scans after resizing, WCAG 2.0 and 2.1 A and AA tags, no final findings |
| Three-engine interactions | Menu, delivery review, short-screen draft retention and private document preview passed |
| Secret comparisons | Compared preview files, evidence and static assets with 19 known local values. No match reported. |

The baseline studio client list timed out once, then [passed separately](screenshots/mission-008/baseline/results.json). The baseline sign-in contrast findings and later accessible-name mismatches for search, account access and screenshot captions were corrected. The matrix checks geometry, route rendering and a subset of accessibility rules. Screen readers, physical devices and exhaustive action coverage remain unverified.

## Navigation timing

| Local Chromium, 1440px | Shared routes | Median load | p95 load |
| --- | ---: | ---: | ---: |
| Mission 007 | 40 | 88.5 ms | 514 ms |
| Mission 008 | 40 | 123.5 ms | 252 ms |

These are Navigation Timing loadEventEnd values in milliseconds from loopback runs with external requests blocked. One sample per shared route, different concurrent loads and warm caches make the comparison directional. The new profile is excluded. No inference about real-user speed or Core Web Vitals is warranted.

## Workflow evidence

A fresh enquiry persisted and its captured email opened the workspace. Signed local Kept sync removed and restored a representative. Studio staff linked the project, assigned responsibility and published a roadmap and journal entry. A customer question and staff response persisted. The uploaded booking screenshot entered quarantine and was cleared locally. The original bytes matched on private download. A second customer was denied. The booking demo confirmed a visit.

The customer requested changes to version 1 and [approved version 2](screenshots/mission-008/journey/approved-version.png) with the earlier feedback intact. Development navigation to the handbook aborted once. The run resumed on the same record and verified the decision, handbook, transfer, sign-out, private file denial and retained approval on return. The updated upload control separately returned HTTP 200. All writes used isolated services.

Chromium also exercised [command search](screenshots/mission-008/controls/command.png), rail collapse, [project selection](screenshots/mission-008/controls/switch.png), preferences, [file views](screenshots/mission-008/controls/file-grid.png), no-results recovery, [failed message retention](screenshots/mission-008/controls/send-error.png), notifications, handbook, [review drafts](screenshots/mission-008/controls/review.png) and the [mobile drawer](screenshots/mission-008/controls/drawer.png). One image decode failed after concurrent browser runs. An isolated repeat returned HTTP 200 WebP images and passed the suite. The intermittent cause remains unconfirmed.

## Screen checklist

Each checked row has both final captures and passed the layout matrix. Links open full-page images. The profile is new.

| View | Before 1440 | After 1440 | Before 390 | After 390 |
| --- | --- | --- | --- | --- |
| ✓ Admin analytics | [1440](screenshots/mission-008/before/admin-analytics-1440.png) | [1440](screenshots/mission-008/after/admin-analytics-1440.png) | [390](screenshots/mission-008/before/admin-analytics-390.png) | [390](screenshots/mission-008/after/admin-analytics-390.png) |
| ✓ Admin candidates | [1440](screenshots/mission-008/before/admin-candidates-1440.png) | [1440](screenshots/mission-008/after/admin-candidates-1440.png) | [390](screenshots/mission-008/before/admin-candidates-390.png) | [390](screenshots/mission-008/after/admin-candidates-390.png) |
| ✓ Admin clients | [1440](screenshots/mission-008/before/admin-clients-1440.png) | [1440](screenshots/mission-008/after/admin-clients-1440.png) | [390](screenshots/mission-008/before/admin-clients-390.png) | [390](screenshots/mission-008/after/admin-clients-390.png) |
| ✓ Admin conversations | [1440](screenshots/mission-008/before/admin-conversations-1440.png) | [1440](screenshots/mission-008/after/admin-conversations-1440.png) | [390](screenshots/mission-008/before/admin-conversations-390.png) | [390](screenshots/mission-008/after/admin-conversations-390.png) |
| ✓ Admin deliverables | [1440](screenshots/mission-008/before/admin-deliverables-1440.png) | [1440](screenshots/mission-008/after/admin-deliverables-1440.png) | [390](screenshots/mission-008/before/admin-deliverables-390.png) | [390](screenshots/mission-008/after/admin-deliverables-390.png) |
| ✓ Admin follow ups | [1440](screenshots/mission-008/before/admin-follow-ups-1440.png) | [1440](screenshots/mission-008/after/admin-follow-ups-1440.png) | [390](screenshots/mission-008/before/admin-follow-ups-390.png) | [390](screenshots/mission-008/after/admin-follow-ups-390.png) |
| ✓ Admin home | [1440](screenshots/mission-008/before/admin-home-1440.png) | [1440](screenshots/mission-008/after/admin-home-1440.png) | [390](screenshots/mission-008/before/admin-home-390.png) | [390](screenshots/mission-008/after/admin-home-390.png) |
| ✓ Admin inbox | [1440](screenshots/mission-008/before/admin-inbox-1440.png) | [1440](screenshots/mission-008/after/admin-inbox-1440.png) | [390](screenshots/mission-008/before/admin-inbox-390.png) | [390](screenshots/mission-008/after/admin-inbox-390.png) |
| ✓ Admin jobs | [1440](screenshots/mission-008/before/admin-jobs-1440.png) | [1440](screenshots/mission-008/after/admin-jobs-1440.png) | [390](screenshots/mission-008/before/admin-jobs-390.png) | [390](screenshots/mission-008/after/admin-jobs-390.png) |
| ✓ Admin pipeline | [1440](screenshots/mission-008/before/admin-pipeline-1440.png) | [1440](screenshots/mission-008/after/admin-pipeline-1440.png) | [390](screenshots/mission-008/before/admin-pipeline-390.png) | [390](screenshots/mission-008/after/admin-pipeline-390.png) |
| ✓ Admin profile | New | [1440](screenshots/mission-008/after/admin-profile-1440.png) | New | [390](screenshots/mission-008/after/admin-profile-390.png) |
| ✓ Admin project decisions | [1440](screenshots/mission-008/before/admin-project-decisions-1440.png) | [1440](screenshots/mission-008/after/admin-project-decisions-1440.png) | [390](screenshots/mission-008/before/admin-project-decisions-390.png) | [390](screenshots/mission-008/after/admin-project-decisions-390.png) |
| ✓ Admin project deliverables | [1440](screenshots/mission-008/before/admin-project-deliverables-1440.png) | [1440](screenshots/mission-008/after/admin-project-deliverables-1440.png) | [390](screenshots/mission-008/before/admin-project-deliverables-390.png) | [390](screenshots/mission-008/after/admin-project-deliverables-390.png) |
| ✓ Admin project documents | [1440](screenshots/mission-008/before/admin-project-documents-1440.png) | [1440](screenshots/mission-008/after/admin-project-documents-1440.png) | [390](screenshots/mission-008/before/admin-project-documents-390.png) | [390](screenshots/mission-008/after/admin-project-documents-390.png) |
| ✓ Admin project handbook | [1440](screenshots/mission-008/before/admin-project-handbook-1440.png) | [1440](screenshots/mission-008/after/admin-project-handbook-1440.png) | [390](screenshots/mission-008/before/admin-project-handbook-390.png) | [390](screenshots/mission-008/after/admin-project-handbook-390.png) |
| ✓ Admin project handover | [1440](screenshots/mission-008/before/admin-project-handover-1440.png) | [1440](screenshots/mission-008/after/admin-project-handover-1440.png) | [390](screenshots/mission-008/before/admin-project-handover-390.png) | [390](screenshots/mission-008/after/admin-project-handover-390.png) |
| ✓ Admin project milestones | [1440](screenshots/mission-008/before/admin-project-milestones-1440.png) | [1440](screenshots/mission-008/after/admin-project-milestones-1440.png) | [390](screenshots/mission-008/before/admin-project-milestones-390.png) | [390](screenshots/mission-008/after/admin-project-milestones-390.png) |
| ✓ Admin project overview | [1440](screenshots/mission-008/before/admin-project-overview-1440.png) | [1440](screenshots/mission-008/after/admin-project-overview-1440.png) | [390](screenshots/mission-008/before/admin-project-overview-390.png) | [390](screenshots/mission-008/after/admin-project-overview-390.png) |
| ✓ Admin project people | [1440](screenshots/mission-008/before/admin-project-people-1440.png) | [1440](screenshots/mission-008/after/admin-project-people-1440.png) | [390](screenshots/mission-008/before/admin-project-people-390.png) | [390](screenshots/mission-008/after/admin-project-people-390.png) |
| ✓ Admin project updates | [1440](screenshots/mission-008/before/admin-project-updates-1440.png) | [1440](screenshots/mission-008/after/admin-project-updates-1440.png) | [390](screenshots/mission-008/before/admin-project-updates-390.png) | [390](screenshots/mission-008/after/admin-project-updates-390.png) |
| ✓ Admin projects | [1440](screenshots/mission-008/before/admin-projects-1440.png) | [1440](screenshots/mission-008/after/admin-projects-1440.png) | [390](screenshots/mission-008/before/admin-projects-390.png) | [390](screenshots/mission-008/after/admin-projects-390.png) |
| ✓ Admin reports | [1440](screenshots/mission-008/before/admin-reports-1440.png) | [1440](screenshots/mission-008/after/admin-reports-1440.png) | [390](screenshots/mission-008/before/admin-reports-390.png) | [390](screenshots/mission-008/after/admin-reports-390.png) |
| ✓ Admin sync | [1440](screenshots/mission-008/before/admin-sync-1440.png) | [1440](screenshots/mission-008/after/admin-sync-1440.png) | [390](screenshots/mission-008/before/admin-sync-390.png) | [390](screenshots/mission-008/after/admin-sync-390.png) |
| ✓ Admin thread | [1440](screenshots/mission-008/before/admin-thread-1440.png) | [1440](screenshots/mission-008/after/admin-thread-1440.png) | [390](screenshots/mission-008/before/admin-thread-390.png) | [390](screenshots/mission-008/after/admin-thread-390.png) |
| ✓ Admin updates | [1440](screenshots/mission-008/before/admin-updates-1440.png) | [1440](screenshots/mission-008/after/admin-updates-1440.png) | [390](screenshots/mission-008/before/admin-updates-390.png) | [390](screenshots/mission-008/after/admin-updates-390.png) |
| ✓ Client account | [1440](screenshots/mission-008/before/client-account-1440.png) | [1440](screenshots/mission-008/after/client-account-1440.png) | [390](screenshots/mission-008/before/client-account-390.png) | [390](screenshots/mission-008/after/client-account-390.png) |
| ✓ Client home | [1440](screenshots/mission-008/before/client-home-1440.png) | [1440](screenshots/mission-008/after/client-home-1440.png) | [390](screenshots/mission-008/before/client-home-390.png) | [390](screenshots/mission-008/after/client-home-390.png) |
| ✓ Client notifications | [1440](screenshots/mission-008/before/client-notifications-1440.png) | [1440](screenshots/mission-008/after/client-notifications-1440.png) | [390](screenshots/mission-008/before/client-notifications-390.png) | [390](screenshots/mission-008/after/client-notifications-390.png) |
| ✓ Client project decisions | [1440](screenshots/mission-008/before/client-project-decisions-1440.png) | [1440](screenshots/mission-008/after/client-project-decisions-1440.png) | [390](screenshots/mission-008/before/client-project-decisions-390.png) | [390](screenshots/mission-008/after/client-project-decisions-390.png) |
| ✓ Client project deliverables | [1440](screenshots/mission-008/before/client-project-deliverables-1440.png) | [1440](screenshots/mission-008/after/client-project-deliverables-1440.png) | [390](screenshots/mission-008/before/client-project-deliverables-390.png) | [390](screenshots/mission-008/after/client-project-deliverables-390.png) |
| ✓ Client project documents | [1440](screenshots/mission-008/before/client-project-documents-1440.png) | [1440](screenshots/mission-008/after/client-project-documents-1440.png) | [390](screenshots/mission-008/before/client-project-documents-390.png) | [390](screenshots/mission-008/after/client-project-documents-390.png) |
| ✓ Client project handbook | [1440](screenshots/mission-008/before/client-project-handbook-1440.png) | [1440](screenshots/mission-008/after/client-project-handbook-1440.png) | [390](screenshots/mission-008/before/client-project-handbook-390.png) | [390](screenshots/mission-008/after/client-project-handbook-390.png) |
| ✓ Client project handover | [1440](screenshots/mission-008/before/client-project-handover-1440.png) | [1440](screenshots/mission-008/after/client-project-handover-1440.png) | [390](screenshots/mission-008/before/client-project-handover-390.png) | [390](screenshots/mission-008/after/client-project-handover-390.png) |
| ✓ Client project overview | [1440](screenshots/mission-008/before/client-project-overview-1440.png) | [1440](screenshots/mission-008/after/client-project-overview-1440.png) | [390](screenshots/mission-008/before/client-project-overview-390.png) | [390](screenshots/mission-008/after/client-project-overview-390.png) |
| ✓ Client project roadmap | [1440](screenshots/mission-008/before/client-project-roadmap-1440.png) | [1440](screenshots/mission-008/after/client-project-roadmap-1440.png) | [390](screenshots/mission-008/before/client-project-roadmap-390.png) | [390](screenshots/mission-008/after/client-project-roadmap-390.png) |
| ✓ Client project updates | [1440](screenshots/mission-008/before/client-project-updates-1440.png) | [1440](screenshots/mission-008/after/client-project-updates-1440.png) | [390](screenshots/mission-008/before/client-project-updates-390.png) | [390](screenshots/mission-008/after/client-project-updates-390.png) |
| ✓ Client projects | [1440](screenshots/mission-008/before/client-projects-1440.png) | [1440](screenshots/mission-008/after/client-projects-1440.png) | [390](screenshots/mission-008/before/client-projects-390.png) | [390](screenshots/mission-008/after/client-projects-390.png) |
| ✓ Client requests | [1440](screenshots/mission-008/before/client-requests-1440.png) | [1440](screenshots/mission-008/after/client-requests-1440.png) | [390](screenshots/mission-008/before/client-requests-390.png) | [390](screenshots/mission-008/after/client-requests-390.png) |
| ✓ Client thread | [1440](screenshots/mission-008/before/client-thread-1440.png) | [1440](screenshots/mission-008/after/client-thread-1440.png) | [390](screenshots/mission-008/before/client-thread-390.png) | [390](screenshots/mission-008/after/client-thread-390.png) |
| ✓ Staff login | [1440](screenshots/mission-008/before/staff-login-1440.png) | [1440](screenshots/mission-008/after/staff-login-1440.png) | [390](screenshots/mission-008/before/staff-login-390.png) | [390](screenshots/mission-008/after/staff-login-390.png) |
| ✓ Workspace login | [1440](screenshots/mission-008/before/workspace-login-1440.png) | [1440](screenshots/mission-008/after/workspace-login-1440.png) | [390](screenshots/mission-008/before/workspace-login-390.png) | [390](screenshots/mission-008/after/workspace-login-390.png) |

## Follow-up checks

Two additional long client messages and staff replies were read back in the browser. The development server repeatedly reloaded the staff page, interrupting the composer. The local production build published the replies successfully even when isolated email delivery failed. The HTTPS test proxy returned 403 for a client write from a mismatched origin. Retrying with the configured local client origin succeeded. These checks used a combination of local builds.

The protected deployment reached READY. Anonymous workspace access redirected with 302. The first CLI checks timed out. With a longer timeout, both entry forms returned 200 with the expected copy, signed-out studio returned 404 and cron returned 429 with rate limiting isolated. Hosted authenticated workflows and successful cron execution remain unverified.

## Email update and release check

After the browser matrix, transactional messages gained a common HTML layout. The sign-in emails have single-use buttons and plain-text links with separate expiry windows. Chromium rendered [workspace](screenshots/mission-008/mail/workspace-390.png) and [studio](screenshots/mission-008/mail/studio-390.png) samples at 320, 390 and 760px. All six checks passed for width and link fidelity. These are local previews. No live email was sent.

The updated build passed 455 Vitest tests in 69 files plus 5 IndexNow tests, ESLint, TypeScript and the production build. The [updated protected preview](https://bpulse-c1zyseud4-zairaiqbals-projects.vercel.app/workspace) uses isolated services. The live status endpoint still reported delivery pending during the release check.
