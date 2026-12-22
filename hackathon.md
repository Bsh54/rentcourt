# Build Break — build log

Project: **RentCourt** — Know what you're signing.
Builder: Bsh54 (shadrakbsh) — Cotonou, Benin (WAT)
Week: Week 2, Dec 21–27, 2026 (deadline Dec 27, 2026, 11:59 PM PT)
Repo: https://github.com/Bsh54/rentcourt
Live: (deployed link goes here)
Convex deployment: https://expert-marten-823.convex.cloud

## Idea

New York renters sign leases full of clauses that are simply illegal: a two-month deposit when the
law caps it at one month, a late fee of 10% per day when the cap is $50 or 5%, a clause that waives
the right to repairs. Nobody reads 8 pages of legalese, and lawyers cost more than the deposit.

RentCourt reads the lease, fetches the actual New York statute pages (nysenate.gov), finds the
violations, prices them, writes the demand letter to send, records a 30-second avatar briefing,
and keeps the tenant updated on iMessage. Every finding carries the exact clause quote, the
statute, and a link to nysenate.gov — no black box.

## Partner stack

| Partner | Where it lives in the repo | What it does |
| --- | --- | --- |
| **Convex** | `convex/schema.ts`, `leases.ts`, `findings.ts`, `analyze.ts` | reactive DB, file storage, action pipeline, realtime report |
| **Firecrawl** | `convex/firecrawlLaw.ts` | scrapes the live nysenate.gov pages for GOL § 7-108, RPL § 238-a, RPL § 235-b |
| **Mastra** | `convex/mastraAgents.ts` | agents `clauseExtractor`, `clauseJudge`, `letterWriter` |
| **Hedra** | `convex/hedra.ts` | avatar video recap of the findings |
| **Photon** | `convex/photon.ts`, `convex/http.ts`, `convex/agent.ts`, `convex/convex.config.ts` | iMessage bot via `@photon-ai/convex` component (webhook + turn handler) |
| **Supermemory** | `convex/supermemory.ts` | tenant profile — remembers each lease, building, landlord |
| **AssemblyAI** | `convex/assemblyai.ts` | transcribes tenant voice notes into the case file |
| **WorkOS** | `convex/workos.ts` | AuthKit sign-in URL for tenants |
| **Treg** | `convex/treg.ts` | landlord footprint lookup over the Treg MCP server |
| **Sentry** | `convex/sentry.ts` | captures pipeline errors with lease context |
| **Revyl** | `verify.config.ts` | verification config for the flow |
| **Entire** | `.entire/settings.json` | session logging for the build |
| **Git Cafe** | this `hackathon.md` log | structured build log |

`convex/stack.ts` is the single proof hub: every partner's package, env var, host and file.

### before Build Break

No prior commits — the repository was created on Dec 22, 2026 for Week 2. The first commit is
`ad0a9a2` — "feat: RentCourt — NY lease review (retro pixel UI + live Convex pipeline + partner stack)".

## Build timeline (Dec 22, 2026, WAT)

- Dec 22 — Read the Build Break rules and judging rubric; designed the product around one
  defensible, everyday problem (NY tenant rights) with a 5-rule statute rulebook.
- Dec 22 — Generated the sample NYC lease (18 clauses, 4 traps) → `public/samples/nyc-sample-lease.pdf`;
  the deterministic rule engine finds 4/4 violations = **$4,700 recoverable**.
- Dec 22 — Built the retro-pixel UI (Bungee / VT323, thick black borders, hard pixel shadows) —
  landing, live analyzing screen, live report, letter, 30-second video card.
- Dec 22 — Convex: schema + 12 function modules; `analyzeLease` action runs the full pipeline;
  uploaded PDFs parsed with pdf-parse in the Convex Node runtime.
- Dec 22 — Wired every partner module fail-soft: without API keys the rule engine + template
  letter still complete the demo; keys light up Firecrawl / Mastra / Hedra / Supermemory / etc.
- Dec 22 — Created the public repo, pushed commit `ad0a9a2`, published this log.

## Honest notes / limitations

- No partner API keys are set on the deployment yet: Firecrawl/Mastra/Hedra/Supermemory/AssemblyAI/
  WorkOS/Treg/Sentry code paths exist and run, but fail-soft to the deterministic engine.
- The sample lease is a realistic NYC lease written for the demo (Maple Apartments / Sara Doe);
  the same pipeline runs on any uploaded PDF.
- Photon is wired as the real `@photon-ai/convex` component (config + webhook + turn handler);
  the phone number needs to be connected in the Photon dashboard to receive real texts.
