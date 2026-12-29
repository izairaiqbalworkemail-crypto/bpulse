# Product Room browser review · 30 December 2026

[Local journey recording](../../evidence/p002/local-journey.mp4) · [Founder guide](../../P002-FOUNDER.md) · [Release assessment](../../P002.md)

## Automated findings

540 Playwright viewport observations across Chromium, Firefox and WebKit at 320, 390, 768, 1024, 1440 and 1920 CSS pixels. No final document-level horizontal overflow. 52 Chromium axe scans at 390 and 1440 returned no violations in the tested states. Each surface was checked during its development slice. These counts do not represent 540 independent user journeys or a final full regression on one build.

| Surface | Observations | axe scans | Data |
|---|---:|---:|---|
| studio, milestone, overview, roadmap, activity, deliverables, decisions, knowledge, documents | 162 | 18 | [JSON](checks.json) |
| from-thread, handbook-editor, history, reader | 72 | 8 | [JSON](handbook-checks.json) |
| inbox, studio-inbox | 36 | 4 | [JSON](inbox-checks.json) |
| enquire, verify, brief, share, assessment, intake, preferences | 126 | 14 | [JSON](intake-checks.json) |
| portfolio | 72 | 0 | [JSON](portfolio-checks.json) |
| team, revoke, clients, delivery | 72 | 8 | [JSON](role-checks.json) |

The separate Playwright verification spec passed 17 cases and skipped seven by design. Six axe cases run only in Chromium. The WebKit keyboard shortcut check is skipped. This suite exercises both shells, the project workroom, keyboard access to review and the palette.

## Visual and interaction review

- Inspected rendered screenshots and the two-context Chromium workflow. The narrow room uses stacked content. Very long project names wrap. Portfolios use real zero, one, ten and one hundred row sets. The one-project view intentionally leaves space after its only item.
- Studio’s Clients and Delivery cards initially exceeded the viewport by three pixels at 320, 390 and 768. The final card scrolls its table internally and the page stays within the viewport. The team access dialog identifies the member and describes loss of the last organization assignment.
- The original message preview created a duplicate complementary landmark. Using ordinary content inside the dialog resolved it. Checked dismissal with Escape, message-to-decision submission, article withdrawal and the active room clearing on revocation. Reduced motion was requested in browser contexts for the handbook and Studio role runs.
- Remaining manual checks include VoiceOver and NVDA announcements, complete focus restoration after async mutations, physical mobile keyboards and composer position, zoom, forced colors, missing image fallbacks, long message stress and every permission/error combination. No WCAG certification is implied.

## Desktop and mobile

Chromium captures at 1440 and 390. Some are full-page captures. Open the linked originals to inspect text.

| Surface | Desktop | Mobile |
|---|---|---|
| Activity | [1440](activity-1440.png) | [390](activity-390.png) |
| Assessment | [1440](assessment-1440.png) | [390](assessment-390.png) |
| Brief | [1440](brief-1440.png) | [390](brief-390.png) |
| Clients | [1440](clients-1440.png) | [390](clients-390.png) |
| Decisions | [1440](decisions-1440.png) | [390](decisions-390.png) |
| Deliverables | [1440](deliverables-1440.png) | [390](deliverables-390.png) |
| Delivery | [1440](delivery-1440.png) | [390](delivery-390.png) |
| Documents | [1440](documents-1440.png) | [390](documents-390.png) |
| Enquire | [1440](enquire-1440.png) | [390](enquire-390.png) |
| From thread | [1440](from-thread-1440.png) | [390](from-thread-390.png) |
| Handbook editor | [1440](handbook-editor-1440.png) | [390](handbook-editor-390.png) |
| History | [1440](history-1440.png) | [390](history-390.png) |
| Inbox | [1440](inbox-1440.png) | [390](inbox-390.png) |
| Intake | [1440](intake-1440.png) | [390](intake-390.png) |
| Knowledge | [1440](knowledge-1440.png) | [390](knowledge-390.png) |
| Milestone | [1440](milestone-1440.png) | [390](milestone-390.png) |
| Overview | [1440](overview-1440.png) | [390](overview-390.png) |
| Preferences | [1440](preferences-1440.png) | [390](preferences-390.png) |
| Projects 0 | [1440](projects-0-1440.png) | [390](projects-0-390.png) |
| Projects 1 | [1440](projects-1-1440.png) | [390](projects-1-390.png) |
| Projects 10 | [1440](projects-10-1440.png) | [390](projects-10-390.png) |
| Projects 100 | [1440](projects-100-1440.png) | [390](projects-100-390.png) |
| Reader | [1440](reader-1440.png) | [390](reader-390.png) |
| Revoke | [1440](revoke-1440.png) | [390](revoke-390.png) |
| Roadmap | [1440](roadmap-1440.png) | [390](roadmap-390.png) |
| Share | [1440](share-1440.png) | [390](share-390.png) |
| Studio | [1440](studio-1440.png) | [390](studio-390.png) |
| Studio inbox | [1440](studio-inbox-1440.png) | [390](studio-inbox-390.png) |
| Team | [1440](team-1440.png) | [390](team-390.png) |
| Verify | [1440](verify-1440.png) | [390](verify-390.png) |

## Journey frames

- [Accept](journey/accept.png)
- [Empty](journey/empty.png)
- [Schedule](journey/schedule.png)
- [Delivery](journey/delivery.png)
- [Feedback](journey/feedback.png)
- [Compare](journey/compare.png)
- [Proposal](journey/proposal.png)
- [Accepted](journey/accepted.png)
- [Article](journey/article.png)
- [Guide](journey/guide.png)
- [Article read](journey/article-read.png)
- [Published](journey/published.png)
- [Confirmed](journey/confirmed.png)
- [Remove access](journey/remove-access.png)
- [Revoked](journey/revoked.png)
