# GROWTH-OPS · Madiha's weekly checklist

**Purpose:** 30 minutes a week, same order, written down. The goal is qualified
enquiries, not more pages.

**Before the first week:** the owner must verify Search Console and set the
Umami variables (`OWNER-BLOCKERS.md` §1). Until both are live, weeks 1–2 are
setup, not reporting. Do not invent numbers to fill the gaps.

---

## The five-minute version

1. **Search Console:** new queries, pages with impressions but no clicks.
2. **Umami:** organic sessions, enquiries, tool completions.
3. **Enquiries:** how many, from where, and did anyone reply within one business day.
4. **One action** for the next week, written in the log.

---

## Weekly (30 minutes, same day each week)

### 1. Search Console — 10 minutes

Open **Performance**, last 28 days, country = world.

- Which **non-branded** queries produced impressions? Write the top 10.
- Which pages have impressions but a CTR under 2%? Those are title/description
  candidates, not rewrite candidates.
- Which queries are at position 4–10? Those are the ones to improve with
  evidence, not more words.
- **Index coverage:** any new error or exclusion? If yes, fix before publishing.

Record: date, top queries, one page to improve.

### 2. Umami — 10 minutes

- Organic sessions and the top 5 landing pages.
- Referrers: any new domain, including AI engines.
- Events: `tool.completed`, `check.started`, `contact.started`, `read.started`.
- Compare with the previous week. A single week is noise; four weeks is a trend.

Record: sessions, enquiries, tool completions, one anomaly.

### 3. Enquiry desk — 5 minutes

- Every enquiry has a reply within one business day. If not, that is the week's
  first fix.
- Tag the source: search, referral, direct, directory, AI.
- Note the budget band and the stated timeline. Do not chase a lead twice.

Record: count by source, median first-reply time.

### 4. Publishing — 5 minutes

- One backlog item in progress, one finished. `PUBLISHING-BACKLOG.md` is the
  queue; do not add a topic that is not in it.
- Every new page links to exactly one service and one tool.
- Before publishing: `pnpm test`, `pnpm build`, `pnpm seo:audit`.

Record: the page, the query it answers, the date.

---

## Monthly (2 hours, first Monday)

1. **Compare 28-day and 90-day windows.** Note seasonality; do not explain it away.
2. **Re-rank the backlog** by impressions × CTR × commercial intent. Delete what
   is not earning attention after two cycles.
3. **One improvement:** a page, a tool, or a next step. Not a redesign.
4. **One authority action:** a talk, a publication pitch, a directory update.
   Nothing paid, nothing fake.
5. **Re-run the AI benchmark** on the same day, same questions, same tool.
   Record the answers and citations; do not summarise them into a score.
6. **Update `CONTENT_UPDATED`** only if public content actually changed.

---

## Distribution (what actually works here)

| Channel | What to post | Frequency | Do not |
|---|---|---|---|
| LinkedIn | One engineering decision from a study, with the trade-off | 1–2×/week | "Top 10" lists, award language |
| GitHub | A real fix or a small tool with a README | When shipped | Empty repos |
| Lahore meetups / universities | One talk from a study | 1 per quarter | Sales pitches |
| Publications | A technical piece from the authority plan | 1 pitch/month | AI-written submissions where banned |
| Directories | Keep NAP and services consistent | Quarterly check | Bought reviews |

**One rule:** every post links to a page that already exists and answers the
question. No post exists only to create a backlink.

---

## AI search visibility

- Ask the same 59 questions on the same day each month, in a fresh session.
- Record the platform, model, date, whether bpulse was named, and the cited URL.
- A single answer is not a ranking. Compare like with like across months.
- If a model names a competitor, read *why*: a cited page, a price, a case
  study. That is the gap to fix.
- Never add hidden text, crawler-specific pages or prompt injections.

---

## What not to do

- Do not publish a page for a query with no commercial intent just to grow the
  sitemap.
- Do not claim a ranking, a traffic figure, a review or a client outcome that is
  not measured.
- Do not buy links, reviews or directory placements.
- Do not add a second analytics tool.
- Do not change AI-training crawler permissions without the owner.
- Do not report a lab Lighthouse score as field data.

---

## The weekly log

Keep a single file, `docs/seo/WEEKLY-LOG.md`, one row per week:

| Date | Sessions | Enquiries | Tool completions | Top new query | Action taken | Result next week |
|---|---|---|---|---|---|---|

If a column is empty because tracking is not live, write **not measured**. An
empty cell that looks like zero is how a false trend starts.