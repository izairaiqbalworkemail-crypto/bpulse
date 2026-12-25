# MARKET INTELLIGENCE

**Date:** 25 Dec 2026
**Evidence quality:** **hypothesis, not measurement.** No market size, no demand
volume and no contract economics were measured. What follows is a prioritisation
model applied to observable evidence: where the competitors are, what they
publish, and what the search terms say. Every row is marked with its evidence
type. Replace with measured data as soon as Search Console and analytics exist.

---

## 1. The model

```
priority = commercial fit × demand evidence × ability to deliver
           × competitive accessibility × expected contract economics
```

Each factor is scored 1–3. A market is a first-wave market only if it scores 3
on at least three factors and never scores 1 on commercial fit.

---

## 2. The markets

| Market | Commercial fit | Demand evidence | Ability to deliver | Competitive accessibility | Contract economics | Score | Wave |
|---|---|---|---|---|---|---|---|
| United States | 3 | 3 | 2 | 2 | 3 | **13** | **1** |
| United Kingdom | 3 | 3 | 3 | 2 | 3 | **14** | **1** |
| United Arab Emirates | 3 | 2 | 3 | 3 | 3 | **14** | **1** |
| Canada | 3 | 2 | 2 | 2 | 3 | 12 | 2 |
| Australia | 3 | 2 | 2 | 2 | 3 | 12 | 2 |
| Ireland | 3 | 2 | 3 | 3 | 2 | 13 | 2 |
| Netherlands | 3 | 2 | 3 | 3 | 2 | 13 | 2 |
| Switzerland | 3 | 2 | 3 | 2 | 3 | 13 | 2 |
| Germany | 2 | 2 | 2 | 1 | 3 | 10 | 3 |
| France | 2 | 2 | 2 | 1 | 3 | 10 | 3 |
| Nordics (SE NO DK FI) | 2 | 2 | 2 | 2 | 2 | 10 | 3 |
| Saudi Arabia | 2 | 2 | 2 | 2 | 2 | 10 | 3 |
| Qatar | 2 | 1 | 2 | 2 | 2 | 9 | 3 |
| Singapore | 2 | 2 | 1 | 2 | 2 | 9 | 3 |
| New Zealand | 2 | 1 | 1 | 2 | 2 | 8 | 3 |
| Pakistan | 2 | 2 | 3 | 1 | 1 | 9 | delivery base |

**Why the UK, US and UAE lead:**

- **UK** — the same buyer shape as the US, English, a strong preference for
  fixed-price work with the code handed over, and a shortlist culture that
  directories serve. 4–5 hours of overlap with Pakistan, which is the honest
  number (`islamabadwebdeveloper.com`, 25 Dec 2026).
- **US** — the largest density of founders with a stuck product and a budget.
  The search terms the site already targets are US-shaped. The cost is the
  timezone: **no overlap** with any US zone.
- **UAE** — smaller volume, real AI implementation demand, a willingness to buy
  fixed-scope delivery, and the easiest travel and trust logistics.

**Why not the rest yet:** Germany and France need language and local procurement
norms. The Nordics are small and saturated with high-quality local studios.
Singapore and New Zealand are small. Saudi and Qatar are relationship-driven and
slow. None of these is a first wave.

**Pakistan is the delivery base, not a target market.** The local market pays
hourly bands of $25–$49 (`COMPETITOR-INTELLIGENCE.csv` rows 17–19), which is the
exact model bpulse refuses.

---

## 3. What the competitors tell us about each market

| Market | Who is already there | What they publish | Opening |
|---|---|---|---|
| US | Toptal, thoughtbot, Netguru, BairesDev, Intellectsoft | almost no prices; named clients with metrics | a published fixed band and a fixed-verdict audit |
| UK | Netguru, Shipkit, Codegen studios | some fixed tiers | the same, plus honest timezone and jurisdiction guidance |
| UAE | 10Pearls, VentureDive, Appinventiv, regional studios | no prices; discovery calls | AI implementation with a fixed scope |
| Pakistan | Arbisoft, Devsinc, InvoZone, CodeNinja, Tkxel | hourly bands, team counts, directory badges | nothing: the market buys hourly |

---

## 4. What is unknown

- **No market size figure is claimed.** Total addressable demand was not
  measured for any market.
- **No contract economics were measured.** The band $18,000–$95,000 is bpulse's
  own published range, not a market rate.
- **No language or legal review was done** for Germany, France or the Nordics.
- **No procurement research** was done for enterprise buyers in any market.

---

## 5. The rule

**Do not build country landing pages.** A market is entered by writing one page
that answers a real buyer question in that market's terms, with real evidence,
and only when the market is in wave 1 or 2. A page that exists only to capture
"software development company in <country>" is a doorway page and will not be
built.