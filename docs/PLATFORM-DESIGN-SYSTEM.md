# PLATFORM DESIGN SYSTEM

The portal and the operations desk speak the landing page's language. This
document records the tokens, the type scale and the components so the next
screen is built from the same system rather than invented again.

---

## 1. Tokens

The brand tokens live in `src/app/pulse.css`. The portal does not redefine them;
it maps its local names onto them.

| Role | Token | Value |
|---|---|---|
| Ground | `--bp-cloud` | `#F8F9FC` |
| Surface | `--bp-white` | `#FFFFFF` |
| Ink | `--bp-graphite` | `#171923` |
| Body | `--bp-soft` | `#4B5166` |
| Meta | `--bp-mute` | `#6F758B` |
| Hairline | `--bp-line` | `#E1E5F0` |
| Action | `--bp-blue` | `#3545EE` |
| Action, pressed | `--bp-blue-deep` | `#2632C9` |
| Attention | `--bp-coral` | `#FF6547` |
| Mist | `--bp-mist` | `#E3E8FF` |

One ease: `--bp-ease: cubic-bezier(0.2, 0.7, 0.1, 1)`.

Card shadow: `0 1px 2px rgba(23,25,35,.04), 0 12px 32px -18px rgba(23,25,35,.18)`.

---

## 2. Type

One family: Geist. Mono (IBM Plex Mono) is reserved for identifiers and
references.

| Role | Size | Weight | Tracking |
|---|---|---|---|
| Masthead | `clamp(2.1rem, 3.8vw, 3.1rem)` | 700 | `-0.04em` |
| Page title | `clamp(1.7rem, 2.6vw, 2.2rem)` | 700 | `-0.038em` |
| Entry title | 19px | 650 | `-0.022em` |
| Section heading | 15px | 650 | `-0.012em` |
| Body | 14.5px | 400 | — |
| Meta | 12px | 500 | — |

No tracked capitals anywhere in the portal. Labels are sentence case at one step
smaller than the body.

---

## 3. Spacing and radius

A 4px base: 4, 8, 12, 16, 20, 24, 28, 40, 48.

| Element | Radius |
|---|---|
| Card | 16px |
| Action card | 16px |
| Pill button | 999px |
| Input | 8px |
| Stage pill | 999px |

---

## 4. Components

### 4.1 Masthead

Sits on the ground, never inside a box. An eyebrow line (organization, reference,
stage), a large title, and one sentence of context.

### 4.2 Action card

The one thing that needs a person. A white card with a coral left rule, a coral
label, a 17px statement, and a cobalt pill with the arrow in a white circle.

Only one per screen. If nothing needs the client, the card is absent rather than
empty.

### 4.3 Stage rail

Three factual stages from the engagement record, with one continuous cobalt line
to the current stage. No percentage is invented; the milestone count is shown
beside it as a count.

### 4.4 Section rule

A 15px heading with a hairline beneath. No box, no tracked label.

### 4.5 Entry

A date in the left margin, a title, a body, a byline. Separated by hairlines, not
cards. Used for updates, decisions and requests.

### 4.6 Fact rail

A definition list with hairline dividers. Key on the left in 12px meta, value on
the right in 13px ink.

### 4.7 Project index

A row per project: name, reference, next milestone, flags, stage pill, arrow.
No card grid.

### 4.8 Status pill

A small rounded pill with a tinted ground. Used for stages and delivery states.

---

## 5. Operations desk

The desk uses the same tokens and type scale with its own density: 12.5px body,
hairline tables, 10px cells, no decoration. Its page title uses the same weight
and tracking as the portal, so the two surfaces read as one product.

Navigation is grouped (Work, Delivery, Growth, System). Project work lives in
tabs inside `/admin/projects/[id]`, not in the sidebar.

---

## 6. Motion

| Rule | Value |
|---|---|
| Properties | `transform`, `opacity`, `background-color`, `border-color` only |
| Duration | 180ms interaction, 400ms state change |
| Ease | `var(--bp-ease)` |
| Reduced motion | All transitions collapse; content is visible without scripting |

---

## 7. Accessibility

| Requirement | How |
|---|---|
| Contrast | Ink on white is 15.8:1; soft on white is 8.1:1; meta is 5.1:1 |
| Focus | A visible 2px cobalt ring on every interactive element |
| Landmarks | One `main`, one `h1` per page, a skip link |
| Labels | Every input has a `label for` or an `aria-label` |
| Target size | 32px minimum for a control, 44px on touch |
| Semantics | Real `nav`, `main`, `article`, `ol`/`ul`, `details`/`summary` |

Verified in the browser suite: every client page has one `main`, one `h1`, and
no unnamed link, button or field.

---

## 8. What not to do

- Do not add a second typeface. The portal is Geist and Plex Mono.
- Do not use tracked uppercase labels in the portal.
- Do not put a card inside a card.
- Do not invent a percentage, a metric, a customer or a testimonial.
- Do not use a gradient as a surface.
- Do not animate layout properties.
