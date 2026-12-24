> **Archived 25 Dec 2026.** A dated snapshot, kept for history. Do not use its
> counts, prices or roadmap items; read `../CURRENT_STATE.md` and `../README.md`.

# 08 · Analytics and monitoring

**Date:** 24 Dec 2026
**Rule:** audit before adding. The site already has privacy-friendly analytics.
Do not install a duplicate.

---

## 1. What exists

| Layer | Where | Notes |
|---|---|---|
| Public page + event tracking | `src/lib/analytics/*`, `src/components/analytics/PublicAnalytics.tsx` | Self-hosted **Umami** via `NEXT_PUBLIC_UMAMI_SCRIPT_URL` + `NEXT_PUBLIC_UMAMI_WEBSITE_ID` |
| Portal analytics | Same component | **PostHog** via `NEXT_PUBLIC_POSTHOG_HOST` + `NEXT_PUBLIC_POSTHOG_KEY`; authenticated portal only |
| Event vocabulary | `analyticsEvents` in `src/lib/analytics/events.ts` | 28 named events, each with an allow-list of props |
| PII guard | `cleanAnalyticsProps` | Drops keys matching `email\|company\|name\|description\|body\|text\|message\|note\|token` and any value containing `@` |
| Route guard | `shouldTrack` / `track` | Never tracks `/brief/`, `/report/`, `/read/`, `/match/`, `/careers/diagnostic/`, `/careers/status/`, `/admin`, `/studio`, `/portal` |
| Kill switch | `NEXT_PUBLIC_ANALYTICS_DISABLED=1` | Disables all public tracking |

### The events that matter commercially

`read.started`, `read.submitted`, `session.started`, `check.started`,
`check.submitted`, `slice.started`, `match.started`, `match.completed`,
`contact.started`, `direct.started`, `pricing.viewed`, `pricing.rung.clicked`,
`intake.step.abandoned`, `intake.resumed`.

## 2. What to set up (owner access required)

1. **Google Search Console** — verify the domain (DNS preferred), submit
   `https://bpulse.dev/sitemap.xml`. This is where real queries appear.
2. **Bing Webmaster Tools** — import from GSC.
3. **Umami dashboard** — confirm the script and website id are set in
   production, and that the `PAGE` event fires.
4. **Sitemap submission** — automatic via GSC once verified.
5. **AI referral dimension** — in Umami, add a referrer filter for
   `chatgpt.com`, `perplexity.ai`, `bing.com`, `google.com`, `gemini.google.com`.
   Do not add a second tracker.

## 3. Organic conversion measurement

The commercial goal is **qualified inbound leads**, not rankings. Measure:

| Metric | Source | Definition |
|---|---|---|
| Organic sessions | Umami referrer = search | Sessions from a search engine |
| Organic qualified leads | Umami events | `read.submitted`, `contact.started`, `direct.started`, `check.submitted` from an organic session |
| Organic conversion rate | Derived | Organic qualified leads ÷ organic sessions |
| Tool completions | Umami | `/tools/mvp-cost` views that reach the recommended product CTA |
| Mission starts | Umami | `check.started`, `slice.started`, `session.started` |
| Indexed pages | GSC | Page Indexing report |
| Non-branded impressions | GSC | Queries report, excluding `bpulse` |
| Branded visibility | GSC | `bpulse`, `breakthrough pulse` |
| AI referral sessions | Umami referrer | Sessions from AI answer engines |
| Referring domains | Umami | Authority progress |

Do not record private prospect data. The existing guard already blocks it; keep
new events on the allow-list pattern in `allowedEventProps`.

## 4. Baseline (to be filled after deploy)

| Metric | Value | Date | Method |
|---|---|---|---|
| Indexed pages | — | — | GSC |
| Organic sessions (30d) | — | — | Umami |
| Organic qualified leads (30d) | — | — | Umami |
| Branded impressions (30d) | — | — | GSC |
| Non-branded impressions (30d) | — | — | GSC |
| Referring domains | — | — | Umami |
| AI referral sessions (30d) | — | — | Umami |

Do not invent a baseline. Fill it after the deploy and GSC verification.

## 5. AI visibility benchmark

Run the 50-question benchmark in `05-AI-DISCOVERY.md` monthly. Record named /
cited / absent and the competitor named. Do not fabricate an "AI visibility
score".