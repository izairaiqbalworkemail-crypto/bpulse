# Mission 014 — accessibility and visual sweep

**Date:** 29 December 2026  
**Scope:** client `http://127.0.0.1:5175` and studio `http://127.0.0.1:5176`.  
**Method:** Playwright from `bpulse-platform`, Chromium, Firefox and WebKit. Sign-in used the Token field and `GET /api/v1/dev/mail`. Screenshots contain no sign-in token.

This is an automated sweep. It is not a human VoiceOver, NVDA or real Safari pass.

## Screenshots

The 32 Mission 013 baseline files were recaptured into `docs/screenshots/mission-014/after/`. Client Today, Knowledge at 390, Account, and signed-in studio views were compared with the baseline. The designed shell is still there. Account now shows separate email and in-app preference checkboxes. Knowledge at 390 no longer overflows. Studio Delivery at 390 has no horizontal overflow in the recorded check.

The first studio pass photographed the token form because staff mail was not sent while `STAFF_ALLOWLIST` was empty. Those files were deleted. The recapture waited for the studio heading `What needs attention`.

## Automated results

`docs/screenshots/mission-014/axe.json` records no serious or critical violations for:

- Chromium client workroom and Today
- Chromium, Firefox and WebKit client Today, including forced colors
- Chromium, Firefox and WebKit signed-in studio overview
- Chromium, Firefox and WebKit signed-in studio overview with forced colors

Recorded interaction checks passed: Knowledge overflow at 390, mobile navigation open and Escape, first Tab reaching a control, command palette open and Escape, composer labelled Message and keyboard-focusable, studio Delivery overflow at 390.

## Not performed

- Human VoiceOver
- Human NVDA
- Real Safari, as opposed to Playwright WebKit
- Browser zoom certification
- A claim of assistive-technology certification
