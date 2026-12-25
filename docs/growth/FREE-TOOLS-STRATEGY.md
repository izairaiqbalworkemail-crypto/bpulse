# FREE TOOLS STRATEGY

**Date:** 25 Dec 2026
**Rule:** a tool must solve a real problem, give a useful result without a sales
call, state its assumptions, explain its limits, and offer a relevant next step.
A generic wrapper that adds nothing is not built.

---

## 1. The two existing tools, audited

| Tool | What it does | Strength | Weakness | Action |
|---|---|---|---|---|
| `/tools/mvp-cost` | estimates an MVP cost and ends in a published band | ends in a fixed band, not a range; transparent assumptions | completion is unmeasured; the band is the only differentiator | measure completion; sharpen the assumptions; link to `/check` |
| `/tools/build-vs-buy` | a build-versus-buy decision framework | one intent, no quiz theatre | unmeasured; thin evidence of demand | measure completion; keep it; do not add questions |

**The measurement gap is the real finding.** `tool.completed` is wired into both
calculators, but analytics is disabled in production, so **no completion has ever
been observed**. Turning analytics on is a prerequisite for every decision below.

---

## 2. The candidate list, scored

Scored on demand evidence × usefulness × originality × linkability × commercial
fit ÷ implementation cost. 1–3 each; the score is the product ÷ cost.

| # | Tool | Demand | Use | Original | Link | Fit | Cost | Score | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| 1 | LLM inference cost calculator | 3 | 3 | 2 | 3 | 3 | 2 | **13.5** | **build next** |
| 2 | Recovery readiness assessment | 3 | 3 | 3 | 3 | 3 | 3 | **9** | **build next** |
| 3 | Technical debt prioritisation worksheet | 2 | 3 | 2 | 2 | 2 | 1 | 12 | candidate |
| 4 | Software handover checklist | 2 | 3 | 2 | 2 | 2 | 1 | 12 | candidate |
| 5 | Tenant-isolation verification checklist | 2 | 3 | 3 | 2 | 2 | 2 | 6 | later |
| 6 | API architecture planner | 2 | 2 | 2 | 2 | 2 | 2 | 4 | no |
| 7 | Mobile release readiness checklist | 2 | 2 | 1 | 2 | 1 | 1 | 4 | no |
| 8 | Cloud cost comparison | 2 | 2 | 1 | 1 | 1 | 2 | 2 | no |
| 9 | AI readiness assessment | 1 | 1 | 1 | 1 | 1 | 1 | 1 | **no** — quiz theatre |
| 10 | Project scope generator | 2 | 2 | 1 | 1 | 2 | 2 | 2 | no |

**Build at most two, and only after the existing two are measured.** The two
with the highest scores are the LLM inference cost calculator (it feeds R3 and
the pricing cluster) and the recovery readiness assessment (it feeds the wedge).

---

## 3. The rules for any tool

1. **No sales call to get a result.** The result is on the page.
2. **State the assumptions** in the page, not in a footnote.
3. **State the limits.** What the tool cannot tell you.
4. **No invented benchmarks.** If a number is an assumption, label it.
5. **No personal data.** Nothing is stored; nothing is sent.
6. **A relevant next step** that is a real product, not a contact form.
7. **Works on mobile.**
8. **A measurable completion event** (`tool.completed`, allow-listed props only).

---

## 4. What not to build

- A generic calculator that returns a range.
- An "AI readiness" quiz.
- A tool that needs a login.
- A tool whose only purpose is a keyword.
- A third tool before the first two are measured.