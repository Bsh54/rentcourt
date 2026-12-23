# Build Break — build log

Project: **RentCourt** — Know what you're signing.
Builder: Bsh54 (shadrakbsh) — Cotonou, Benin (WAT)
Week: Week 2, Dec 21–27, 2026 (deadline Dec 27, 2026, 11:59 PM PT)
Repo: https://github.com/Bsh54/rentcourt
Live: https://rentcourt.pages.dev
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
| **Firecrawl** | `convex/firecrawlLaw.ts` | scrapes the live nysenate.gov pages for GOL § 7-108, RPL § 238-a, RPL § 235-b (Firecrawl v2 `/scrape`) |
| **Mastra** | `convex/mastraAgents.ts` | agents `clauseExtractor`, `clauseJudge`, `letterWriter` |
| **RodiumAI** | `convex/mastraAgents.ts`, `convex/hedra.ts` | LLM gateway behind Mastra (Claude Haiku 4.5 to extract + judge, Claude Sonnet 4.6 for the demand letter) and TTS voicetrack for the avatar video |
| **Hedra** | `convex/hedra.ts` | avatar video recap — Hedra v3 API: `/files` upload → `/models/hedra-avatar` job → `/jobs/{id}` poll |
| **Photon** | `convex/photon.ts`, `convex/http.ts`, `convex/agent.ts`, `convex/convex.config.ts` | iMessage bot via `@photon-ai/convex` component (webhook + turn handler) |
| **Supermemory** | `convex/supermemory.ts` → `memories` | tenant profile + **visible “We remember you” card** (prior leases from the same landlord) |
| **AssemblyAI** | `convex/assemblyai.ts` → `voiceNotes` | **voice-note recorder on the Report** → transcript in the case file |
| **WorkOS** | `convex/workos.ts`, `convex/users.ts` | AuthKit sign-in button in the header → `users` row + leases attached to `userId` |
| **Treg** | `convex/treg.ts` → `landlordChecks` | landlord footprint over the Treg MCP server → **visible “Landlord check” card** in the Report |
| **Sentry** | `convex/sentry.ts` | captures pipeline errors with lease context |
| **Revyl** | `verify.config.ts` | verification config for the flow |
| **Entire** | `.entire/settings.json` | session logging for the build |
| **Git Cafe** | this `hackathon.md` log | structured build log |

`convex/stack.ts` is the single proof hub: every partner's package, env var, host and file.

### Before Build Break

No prior commits — the repository was created on Dec 22, 2026 for Week 2. The first commit is
`ad0a9a2` — "feat: RentCourt — NY lease review (retro pixel UI + live Convex pipeline + partner stack)".

## Build timeline (Dec 22, 2026, WAT)

- Dec 22 — Read the Build Break rules and judging rubric; designed the product around one
  defensible, everyday problem (NY tenant rights) with a 29-rule statute rulebook, all cited to primary sources.
- Dec 22 — Generated the sample NYC lease (18 clauses, 7 traps) → `public/samples/nyc-sample-lease.pdf`;
  the deterministic rule engine finds 7 violations = **$5,415 recoverable**.
- Dec 22 — Built the retro-pixel UI (Bungee / VT323, thick black borders, hard pixel shadows) —
  landing, live analyzing screen, live report, letter, 30-second video card.
- Dec 22 — Convex: schema + 12 function modules; `analyzeLease` action runs the full pipeline;
  uploaded PDFs parsed with pdf-parse in the Convex Node runtime.
- Dec 22 — Wired every partner module fail-soft: without API keys the rule engine + template
  letter still complete the demo; keys light up Firecrawl / Mastra / Hedra / Supermemory / etc.
- Dec 22 — Created the public repo, pushed commit `ad0a9a2`, published this log.
- Dec 22 — Deployed the front-end to Cloudflare Pages → https://rentcourt.pages.dev.
- Dec 22 — **Live partner keys wired on the Convex deployment** (RodiumAI, Firecrawl, Hedra):
  Mastra agents run through RodiumAI (Haiku 4.5 for extraction + clause judging, Sonnet 4.6 for
  the demand letter — Mastra adds an LLM explanation on top of the rule engine, $5,415); Firecrawl scrapes the
  5 live nysenate.gov statute pages (`rawMarkdown` + `fetchedAt` stored on every rule); Hedra v3
  accepts the avatar image + narration upload and returns a job id.
- Dec 23 — WorkOS AuthKit wired end-to-end: `Sign in` button in the header → hosted AuthKit →
  `workos.completeLogin` exchanges the code, upserts the tenant in `users`, and every new lease
  (upload or sample) is attached to that `userId`. Redirect URI `https://rentcourt.pages.dev/`
  registered; `http://localhost:5173/` added for local dev.

## Honest notes / limitations

- Partner keys live on the deployment: **RodiumAI** (LLM + TTS), **Firecrawl** (live statutes),
  **Hedra** (avatar video), **Supermemory** (tenant memory ? document saved, id returned),
  **AssemblyAI** (voice notes ? transcription completes), **Treg** (landlord check via
  `treg.web.search:free`, real NYC owner/violation results), **Sentry** (error monitoring),
  **WorkOS** (AuthKit keys), **Photon** (project + API key + webhook destination).
  Firecrawl, RodiumAI, Supermemory, AssemblyAI and Treg are verified live end-to-end.
  Hedra accepts the uploads and job submission but the API wallet balance is $0.00 ? the submit
  returns `402 INSUFFICIENT_BALANCE` (this run costs $0.73 at 540p), so a top-up is needed to render
  the mp4. The video card falls back to the captioned script player until then.
- WorkOS login UI is wired (Sign in → AuthKit → `users` + `leases.userId`); the Photon phone number is the last piece to verify (keys + webhook are set).
- The sample lease is a realistic NYC lease written for the demo (Maple Apartments / Sara Doe);
  the same pipeline runs on any uploaded PDF.
- Photon is wired as the real `@photon-ai/convex` component (config + webhook + turn handler);
  the phone number needs to be connected in the Photon dashboard to receive real texts.
