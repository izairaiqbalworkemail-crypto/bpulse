# Breakthrough Pulse application design system

[Client workspace](screenshots/mission-008/after/client-home-1440.png) · [Studio](screenshots/mission-008/after/admin-home-1440.png) · [Mobile navigation](screenshots/mission-008/controls/drawer.png)

## Foundation

The authenticated layouts share [Desk](../src/components/workspace/Desk.tsx) and its [CSS module](../src/components/workspace/Desk.module.css). Keep private navigation and project names inside the session boundary. Sign-in pages stand alone. Public marketing styles remain separate.

| Role | Value | Application |
| --- | --- | --- |
| Ink | #182036 | Titles, current values and primary body text |
| Secondary | #424e64 | Descriptions and navigation |
| Muted | #59677c | Dates, labels and supporting context |
| Action | #2546eb | Primary command, selection and links |
| Active | #1837c9 | Emphasized interaction |
| Canvas and surface | #f6f8fb and white | Separate the page from grouped work |
| Divider | #dfe4ed | Separate adjacent groups without heavy frames |

Use the inherited application typeface with tabular numbers for counts and dates. In the shell, use 11–12px for short metadata, 13–14px for controls and 20px for the brand. Keep instructions in readable body text. Use 8px rounding for navigation, pills for short status labels and circles for identities. Always pair status color with words. Reserve the strongest action for the next decision.

## Layout and behavior

- At 1024px and above the expanded rail occupies 238px. The main column can shrink around content. Keep project switching distinct from switching sections within a project.
- Below 1024px the navigation opens on demand. Narrow project pages use a section selector. When studio tables have little space, pair values with field labels in each row. Keep important values readable when they wrap.
- Command or Control plus K opens [page and project search](screenshots/mission-008/controls/command.png). Provide a visible trigger and a keyboard path. List only destinations available to this user. A project picker changes context explicitly.
- Place the delivery name, version and action beside the evidence. [Review](screenshots/mission-008/controls/review.png) stays bound to the requested version when someone inspects earlier screenshots. Support Escape, focus return and zoom. Arrow navigation applies to multi-image galleries outside zoom.
- Preserve a failed message in the composer and present a recovery action. Keep drafts scoped to their thread during in-app navigation. Never put private text or credentials into a shareable URL.
- Use native controls and dialog semantics. Keep visible control text in its accessible name. Respect reduced motion, retain visible focus and check short viewports with the keyboard. Empty collections should explain what will appear. Filtered lists should offer a way to recover.
- Keep upload progress separate from document clearance. Private previews and downloads require authorization even if a thumbnail was already rendered.

## Acceptance examples

Compare the [desktop and mobile screen index](UI-VERIFICATION.md) before altering shared CSS. Exercise a client review, a studio queue, a failed send and the smallest supported phone layout. Check both sign-in screens independently of the authenticated shell.
