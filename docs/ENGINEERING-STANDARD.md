# Breakthrough Pulse engineering standard

Approved 30 December 2026. This is the company default for new work. It does not
force one language onto every product, and it does not authorise rewriting a
working product for novelty.

Each product keeps its own repository, database, authentication, secrets and
customer records. The parent website owns public company and portfolio facts in
`src/content/products.ts`. Shared production credentials and unrestricted
cross-product access are not used. An integration that must exist uses a
versioned, authenticated API.

Before a new product starts, write down why the chosen stack fits the workload.

## Marketing websites

Use the existing Next.js site architecture where it already fits. Prefer
server-rendered or statically generated pages. Keep client JavaScript small.
Use native CSS and light interaction modules.

Current parent site: Next.js 16.5.3, React 19, TypeScript.

## Integrated SaaS products

Default stack, using currently supported releases rather than experimental ones:

- Current supported Node.js LTS. Node 24 is the local LTS on this machine;
  Node 26 is the current Vercel default for new projects. Pick a supported LTS
  and pin it. Do not start a new product on a deprecated runtime.
- Current stable Next.js and React already proven in this company, unless the
  product brief records a reason to differ.
- Strict TypeScript.
- PostgreSQL.
- Drizzle or explicit SQL.
- Zod contracts.
- pnpm workspaces.
- Turborepo where the repository has more than one package.

Do not upgrade a working project to an experimental release to satisfy this
document.

Perkly already follows this shape: Next.js, PostgreSQL, Drizzle, Better Auth,
pnpm and Turborepo.

## High-performance platforms

Use Go when concurrency, predictable resource use, a persistent API or worker
throughput justify it.

Preferred pieces: `net/http`, pgx, explicit SQL or sqlc, OpenAPI, React and Vite,
SSE where it fits, durable PostgreSQL-backed jobs, Docker, OpenTelemetry.

`bpulse-platform` is a reference for this class of system, not a mandatory
template. Legacy Next.js remains the live client workspace until a separate
cutover decision.

## Browser extensions

WXT, Manifest V3, TypeScript, React, native browser APIs, minimum permissions,
versioned backend contracts. Treat the extension as an untrusted client.

## AI systems

Python for model research, evaluation and data science. Runtime inference goes
through a light application gateway. Prefer a deterministic path when a model
adds no measurable value. Open-weight models need a recorded check of quality,
latency, licence and cost. Probabilistic model output never authorises a
financial transaction.

## Mobile and desktop

React Native and Expo when a mobile product is actually required. Evaluate Tauri
or a native desktop approach against the real requirement. Do not build extra
clients because they are possible.

## Specialised systems

Consider Rust for performance-critical processing, local inference or
memory-sensitive work only after a benchmark shows the investment is needed.

## Performance budgets

Every new product defines and measures its own budget.

Marketing targets: LCP at or below 2.5 s, INP at or below 200 ms, CLS at or
below 0.1, little JavaScript, responsive media.

Application targets: immediate local feedback; ordinary warm reads aiming at
p95 below 50 ms in a region-local test; ordinary persisted writes aiming at
p95 below 100 ms; no unnecessary external call on the critical path.

Extension targets: fast panel open, local prompt improvement, little background
CPU and memory, no needless polling, no interference with other sites.

Financial work puts correctness before speed. Record p50, p95, p99, throughput,
query count, pool wait, resource use and error rate. Localhost numbers are not
global network performance.

## Security and release

Keep secrets out of git remotes, reports and chat. Isolate environments. Health
checks must test the dependencies the page actually needs. Payment, payout and
live sponsorship stay off until commercial, legal and owner gates are met.

A product launch needs verified public destinations, accurate release state,
screenshots of the real interface, privacy copy that matches the implementation,
and a rollback note.
