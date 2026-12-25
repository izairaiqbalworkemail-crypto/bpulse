# AI visibility benchmark

**Date:** 25 Dec 2026
**Status:** instrument prepared; answer engines **not measured**. A partial
search-results pass (11 of 59 questions) is recorded in §6 and is labelled as
search presence, not as an AI answer. Nothing in this file is a claim about how
any model answers.

---

## 1. Why this exists

AI answers are variable: the same prompt can return different sources on
different days, and a single answer is not a ranking. What can be made repeatable
is the **instrument**: a fixed set of questions, asked the same way, recorded
with the date, the platform and the citation. Run monthly, it shows direction.
Run once, it shows nothing.

## 2. The instrument

`AI-SEARCH-BENCHMARK.csv` holds 59 questions: 49 non-branded buyer questions across the
eight commercial clusters, and 10 branded questions. Each row records:

| Column | Meaning |
|---|---|
| `id` | Stable id, so a month can be compared with the previous month |
| `question` | The exact prompt |
| `cluster` | The commercial cluster it belongs to |
| `branded` | Whether the question names bpulse |
| `intent` | commercial / informational / comparison |
| `platform_tested` | What was used, or `not run in this pass` until it is measured |
| `model`, `date`, `location` | What was used, when, and from where |
| `mentioned` | yes / no / unknown |
| `recommended` | yes / no / unknown |
| `cited_url` | The exact URL the answer cited |
| `evidence` | The sentence that supported the answer |
| `limitations` | What the run could not establish |

## 3. How to run it

1. Ask each question in a fresh session, with no prior context.
2. Paste the answer and the citation list into the row.
3. Record the platform, the model name if shown, the date and the location.
4. Do not paraphrase the question between runs.
5. Run the same 59 on the same day each month, and compare like with like.

## 4. What would legitimately improve visibility

These are the resources that give a model something checkable to cite. They are
the same resources the organic plan needs, which is the point.

| Missing resource | Why it would be cited | Status |
|---|---|---|
| A published price ladder with a scope beside each price | Models cite numbers they can attribute; the ladder is already published | **Done** — `/pricing`, `/services` |
| A fixed-verdict code audit with a readable sample report | A concrete method, not an opinion | **Done** — `/check` |
| An honest guide to hiring in Pakistan (time zones, contracts, transfers) | A first-party account of a contested topic | **Done** — `/guides/hire-developers-in-pakistan` |
| A cost guide grounded in published bands | Answers "how much" with numbers | **Done** — `/guides/custom-software-development-cost` |
| A build-versus-buy model the reader can run | A method, not a claim | **Done** — `/tools/build-vs-buy` |
| Named authors with public profiles | Citation needs an attributable source | **Done** — 11 public profiles with Person markup; each guide links its author |
| Original engineering evidence (studies with architecture and trade-offs) | The strongest citable asset | Partial — three evidence-bearing studies deepened; the rest are practice studies |
| Client outcomes with permission | The one asset that cannot be produced without the client's permission | **Blocked on client permission** |

## 5. What will not be done

- No hidden instructions, prompt injections or crawler-specific pages.
- No fake endorsements, reviews or "as seen in" claims.
- No claim that `llms.txt` is a ranking mechanism. It is a discovery aid.
- No invented benchmark of AI visibility. If a number is not measured, it is not
  written down.

## 6. Run 1 — partial, 25 Dec 2026

**What was run:** 11 of the 59 questions, through the authorised web-search tool
available in this environment. This is **ranked search results**, not a
generative answer, so it measures whether bpulse appears in the result set for
the question, not whether a model cites it.

| Result | Count | Rows |
|---|---|---|
| Non-branded questions tested | 8 | ai-04, ai-07, mvp-01, web-01, mobile-01, offshore-01, rescue-01, engage-01 |
| Non-branded mentions observed | **0** | — |
| Branded questions tested | 3 | brand-01, brand-02, brand-03 |
| Branded mentions observed | **2 of 3** | brand-01, brand-02 |
| Brand collisions observed | 3 | BuildPulse (CI), BPulse (data), bp pulse (EV charging) |

**Findings:**

1. **No non-branded presence in this sample.** On cost, audit, rescue,
   offshore and engagement questions, the top results were vendor pages, and
   bpulse was not among them. This is consistent with a new domain with few
   referring links; it is not proof of absence from other result pages.
2. **The full name resolves; the bare name does not.** "What is Breakthrough
   Pulse?" returns the studio. "Where is bpulse based?" returns three unrelated
   companies in Paris, Canada and Colombia. The site should keep using
   "Breakthrough Pulse" as the full name and "bpulse" as the short form beside
   it, never the bare word alone.
3. **Stale URLs are in the index.** Results showed `/how-we-work`, `/rescue`,
   `/work/project-logistics`, `/work/project-third-app` and `/team/ahmad`, all
   of which returned 404. Permanent (308) redirects to the live equivalents were
   added on 25 Dec 2026. Re-indexing is the owner's Search Console check.
4. **A LinkedIn company page exists** (`linkedin.com/company/breakthroughpulse`).
   Ownership must be confirmed by the owner; the URL was not added to the
   structured data until it is.

**Limitations:** one run, one day, one tool, 11 of 59 questions. No answer
engine was used. No mention count is claimed beyond this sample.

---

## 7. The honest baseline

Before the first run, the only defensible statement is: **bpulse has the
first-party material a model needs to answer these questions accurately, and no
measured record of whether it is being cited.** The first run creates that
record.