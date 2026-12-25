# ORIGINAL RESEARCH

**Date:** 25 Dec 2026
**Rule:** every published study explains its method and its limitations. Never
claim to have surveyed hundreds of companies unless those responses exist.

---

## 1. The three strongest opportunities

Selected on originality, buyer relevance, available evidence, feasibility,
distribution potential, reproducibility and commercial relevance.

### R1 — What a five-day code audit actually finds

**Question:** across real recovery engagements, what is the distribution of
verdicts (keep / repair / rebuild), and what does each cost?

**Why it matters:** it is the exact question a buyer asks before spending $1,500,
and no competitor answers it with data.

**Method:** a written, reproducible rubric applied to anonymised engagements.
State the rubric, the sample size, the date range and the limitations. Never
invent a sample.

**Evidence needed:** the audit verdict checklist and the rubric, published.

**Distribution:** the recovery page, `/check`, editorial pitches, the audit
competitors' own audiences.

**Commercial link:** `/check` → `/close`.

**Risk:** if the sample is small, say so. "Three engagements" is a finding, not a
failure.

---

### R2 — An evaluation method for LLM features that survive production

**Question:** what does it take to know whether an LLM feature is ready, and what
does a reproducible evaluation set look like?

**Why it matters:** every AI consultancy sells the feature; nobody sells the
method. bpulse already has an evaluation set.

**Method:** publish the set, the rubric, the runner and the results, including the
failures. Make it reproducible in a fresh clone.

**Evidence needed:** `eval-set.jsonl`, the rubric, the runner, a write-up with the
limitations.

**Distribution:** the AI long tail (RAG, evals, grounding), open source, answer
engines.

**Commercial link:** `/missions/ai` → `/check` (AI) → Standing.

**Risk:** a benchmark that cannot be reproduced is marketing. Publish the code.

---

### R3 — The real cost of running an AI feature

**Question:** what does an LLM feature actually cost per month at a realistic
usage level, and where does the cost go?

**Why it matters:** AI costs are the buyer's second objection after quality, and
the calculators found all return ranges.

**Method:** a transparent model with stated assumptions (tokens per task, task
volume, model prices at a stated date, caching and fallback behaviour). Publish
the spreadsheet.

**Evidence needed:** the model, the assumptions, the date of the prices.

**Distribution:** the pricing cluster, the AI cluster.

**Commercial link:** `/tools/mvp-cost`, `/missions/ai`.

**Risk:** prices change. Date every figure and say the date.

---

## 2. Candidates to test later

| Idea | Originality | Buyer relevance | Feasibility | Priority |
|---|---|---|---|---|
| Software project failure patterns | high | high | medium | P2 |
| Multi-tenant isolation verification | high | medium | medium | P2 |
| Human-in-the-loop automation failures | high | medium | medium | P2 |
| Local model performance on real hardware | high | medium | low (needs hardware) | P3 |
| SaaS architecture decision costs | medium | high | medium | P2 |
| Mobile release readiness | medium | medium | high | P3 |
| API reliability under real load | medium | medium | medium | P3 |

---

## 3. What must never happen

- A survey claim with no responses.
- A benchmark with no method.
- A number presented as field data when it is a lab measurement.
- A study published without its limitations.
- A client's confidential material without written permission.

---

## 4. The evidence register

Every published study adds a row to `EVIDENCE-REGISTER.csv` with its method, its
sample, its date and its limitations. A study without a register row is not
published.