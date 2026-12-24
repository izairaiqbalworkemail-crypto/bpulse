# IndexNow integration

**Status:** integrated 25 Dec 2026.
**Key:** `85bd477491524d66a083964971548acd`
**Key file:** `https://www.bpulse.dev/85bd477491524d66a083964971548acd.txt`
**API:** `https://api.indexnow.org/indexnow`
**Host:** `www.bpulse.dev`

---

## 1. What it does

`scripts/indexnow.mjs` reads the live sitemap, fetches each public page, hashes
its visible content, and compares the hash with the committed state file. It
submits:

- **new** URLs,
- **changed** URLs (the content hash differs),
- **deleted** URLs (present in the state, gone from the sitemap),

and leaves unchanged URLs alone. The state is updated only for batches the API
accepted, so a failed batch is retried on the next run.

## 2. Files

| File | Purpose |
|---|---|
| `public/85bd477491524d66a083964971548acd.txt` | The key file. Contains the key and nothing else. |
| `scripts/indexnow.mjs` | The submission script. Node built-ins only. |
| `scripts/deploy.mjs` | `vercel deploy --prod --yes`, then the submission. |
| `docs/seo/indexnow-state.json` | Last hash and submission time per URL. Committed. |
| `docs/seo/reports/indexnow.jsonl` | Append-only submission log. Committed. |
| `.github/workflows/indexnow.yml` | Manual and daily safety-net run; commits state and log. |

## 3. Exclusions

The sitemap is the source of public URLs, and the script also rejects:

- `/report/`, `/read/`, `/match/`, `/brief/`
- `/careers/diagnostic/`, `/careers/status/`
- `/studio`, `/admin`, `/access`, `/portal`
- `/preview`, `/design`
- `/api/`, `/search-index.json`
- any non-`https` URL, any URL on another host, and any query string

Private and token pages are therefore never submitted.

## 4. Content comparison

The hash is taken from the `<main>` region (or the body when there is no
`<main>`), after removing `<script>` blocks and `/_next/static/...` asset URLs.
That keeps the visible page and its metadata, and ignores the build-specific
chunk names that change on every deploy. Whitespace is collapsed before hashing.

A page whose content did not change is not resubmitted, even if the deployment
SHA changed.

## 5. Rate limits and retries

- Batches of **100 URLs** (the API accepts up to 1000; 100 keeps responses small).
- Up to **4 attempts** per batch.
- `429` and `5xx` are retried with the `Retry-After` header when present, or
  exponential backoff capped at 30 s.
- `400`, `403` and `422` are not retried; the batch is logged and the URLs stay
  unsubmitted so the next run tries again.
- Every batch writes one JSONL row with the URLs, status, attempt and response.
- A failed batch exits non-zero so the deploy wrapper reports it.

## 6. Running it

```bash
pnpm indexnow:dry     # print what would change, submit nothing
pnpm indexnow         # submit changes, update state and log
pnpm indexnow -- --force   # resubmit every public URL
pnpm deploy:prod      # deploy, then submit (the normal release path)
```

Environment overrides: `INDEXNOW_KEY`, `INDEXNOW_HOST`, `INDEXNOW_BASE`,
`INDEXNOW_API`, `INDEXNOW_STATE`, `INDEXNOW_LOG`.

## 7. Deployment automation

`pnpm deploy:prod` runs `vercel deploy --prod --yes`; only if that exits 0 does
it run `scripts/indexnow.mjs`. A failed submission does not roll back a live
deploy, but it exits non-zero so the operator sees it.

The GitHub workflow runs the same script on `workflow_dispatch` and daily at
04:23 UTC. It is a safety net for a missed deploy-time run, not the primary
path. It commits `indexnow-state.json` and the log back to `main`.

## 8. Verification

```bash
curl -i https://www.bpulse.dev/85bd477491524d66a083964971548acd.txt
# HTTP/2 200, content-type: text/plain, body is exactly the key

node scripts/indexnow.mjs --dry-run
node scripts/indexnow.mjs
node scripts/indexnow.mjs        # a later run: "No changes to submit."
```

A later run with **0 submitted** is the proof that unchanged URLs are not
resubmitted.

## 9. Run evidence

**Deployment:** `064d60c` · **Date:** 25 Dec 2026

| Check | Result |
|---|---|
| `GET /85bd477491524d66a083964971548acd.txt` | **200**, `text/plain; charset=utf-8`, 32 bytes, body is exactly the key |
| First run | 127 submitted (100 → **202**, 27 → **200**), 0 failed |
| Corrected run | 14 submitted (**200**), 0 failed — `/read`, `/match` and 12 rehashed pages |
| Second run | **129 unchanged, 0 submitted** |
| Deletion detection | A fixture URL absent from the sitemap was reported as **1 deleted** in a dry run; nothing was submitted |
| State | `docs/seo/indexnow-state.json`, 129 URLs |
| Log | `docs/seo/reports/indexnow.jsonl` |

Two implementation details were found in the first run and fixed:

1. `/read` and `/match` are public pages, not token routes. The filter now
   excludes only `/read/` and `/match/`.
2. Cloudflare rewrites email links with a new key on every request
   (`/cdn-cgi/l/email-protection#…`, `data-cfemail`). The content hash normalizes
   both, so a page with an email address is not resubmitted on every run.

The first run's 127 and the corrected run's 14 are both in the log; the state
now holds all 129 public URLs.