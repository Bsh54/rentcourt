# RentCourt — Know what you're signing.

Lease review for New York renters. Upload a lease PDF, RentCourt reads every clause against New
York tenant law, cites the statute each clause breaks, prices the violation, writes the demand
letter to send as a Gmail draft and checks the landlord's public and NYC HPD record.

Built for **Build Break** (Convex, Dec 14 – Jan 15, 2027; weekly entries close Sunday 11:59 PM PT, final deadline Fri Jan 15, 2027, 5:00 PM PT).

- Live: https://rentcourt.pages.dev
- Repo: https://github.com/Bsh54/rentcourt
- Build log: [`hackathon.md`](./hackathon.md)
- Convex deployment: `https://expert-marten-823.convex.cloud`

---

## 1. What it does

```
Lease PDF ──▶ Firecrawl (live NY statutes) ──▶ clause extraction
         ──▶ 29-rule judge + Mastra/RodiumAI ──▶ findings, citations, dollars
         ──▶ demand letter ──▶ Composio Gmail draft ──▶ Anchor HPD check ──▶ Supermemory profile
```

Every finding carries:

- the clause quoted verbatim, with clause number and page
- the exact New York statute or NYC Admin Code section it breaks
- a link to the primary source it came from
- a dollar value for what the violation costs the tenant
- a plain-English explanation, written by the Mastra agent on RodiumAI

No black box, no "AI says so".

---

## 2. The New York rulebook — 29 rules

All rules live in `convex/rulesData.ts`, are cited in `convex/judge.ts` and are refreshed live
by Firecrawl from 15 primary-source pages (nysenate.gov + the NYC Housing Maintenance Code PDF).

| Category | Rules | Examples |
| --- | --- | --- |
| Deposit | 6 | 1-month cap, advance rent in the same cap, 14-day return, no wear-and-tear deductions, trust account (GOL § 7-108, § 7-103) |
| Fees & late charges | 6 | late fee ≤ min($50, 5%), 5-day grace, returned check ≤ $20, application fee ≤ $20, pet fee, cash receipt (RPL § 238-a, § 235-e) |
| Habitability, repairs, living conditions | 7 | warranty of habitability, heat Oct 1–May 31, hot water 120°F, smoke/CO detectors, window guards, lead paint, entry rules (RPL § 235-b, NYC § 27-2029, § 27-2031, § 27-2045, § 27-2043.1, § 27-2056.1, § 27-2008) |
| Occupancy | 2 | roommate law, sublet consent not unreasonably withheld (RPL § 235-f, § 226-b) |
| Notices, eviction, termination | 6 | 30/60/90-day rent increase notice, 14-day rent demand, reciprocal attorney fees, duty to mitigate, DV termination, 62+ termination (RPL § 226-c, RPAPL § 711(2), RPL § 234, § 227-e, § 227-c, § 227-a) |
| Discrimination | 2 | Section 8 / source of income, families with children (Exec. Law § 296(2)(a)) |

The judge can emit several findings for one clause (for example a late-fee clause that breaks both
the cap and the 5-day grace period).

---

## 3. Screens

| Screen | File | What it shows |
| --- | --- | --- |
| Landing | `src/components/Landing.tsx` | hero, how it works, live sample report, features, audience, FAQ, CTA |
| Intake | `src/components/Intake.tsx` | optional voice note before analysis; AssemblyAI transcribes it, the text is saved on the lease and feeds the judge and letter |
| Analyzing | `src/components/Analyzing.tsx` | live pipeline progress, streamed from Convex `leases.get` + `events` |
| Report | `src/components/Report.tsx` | verdict panel, lease finding cards with citations, "What you told us" reported issues, OK clauses, demand letter + Gmail draft, landlord check, HPD violations, tenant memory |

Reads are Convex realtime subscriptions: the report fills itself while the pipeline runs.

---

## 4. Architecture

```
convex/
  schema.ts          users · leases · clauses · rules · findings · letters · profiles · events
  analyze.ts         pipeline action: PDF → text → clauses → judge → letter → Composio / Treg / Anchor / profile
  judge.ts           deterministic NY rule engine (29 rules, multi-finding) + clause splitter + letter + statement judge (voice note to NY rights)
  rulesData.ts       29 cited rules (GOL, RPL, RPAPL, Exec. Law, NYC Admin Code)
  mastraAgents.ts    Mastra agents: clauseExtractor · clauseJudge · letterWriter (RodiumAI)
  firecrawlLaw.ts    refresh of 15 live statute pages shared by the 29 rules
  composio.ts        Composio: demand letter → draft in the tenant's own Gmail (Mode A)
  letterDeliveries.ts delivery status per lease (connect / drafted / error)
  anchor.ts          Anchor Browser: drives the NYC HPD portal for the landlord's violations
  hpdChecks.ts       HPD violation record per lease
  supermemory.ts     tenant memory + profile
  assemblyai.ts      voice-note transcription
  treg.ts            landlord footprint lookup via Treg MCP
  workos.ts          AuthKit sign-in: authorize URL + code exchange
  users.ts           WorkOS identity → users table (leases attach by userId)
  sentry.ts          error reporting
  stack.ts           partner proof hub: packages, env names, hosts, files

src/
  components/        Landing · Intake · Analyzing · Report · LiveReport · LiveAnalyzing · Header · Footer · Icon
  lib/               types · reportData · convex client
  data/sample.ts     static sample payload used by the landing preview

scripts/
  test-live.mjs      end-to-end sample pipeline against the deployment
  test-extras.mjs    Treg · Supermemory · voice notes · video
  test-voice.mjs     AssemblyAI transcription test
```

Convex functions: `leases`, `clauses`, `findings`, `rules`, `letters`, `events`,
`profiles`, `landlordChecks`, `hpdChecks`, `letterDeliveries`, `memories`, `voiceNotes`, `users`, `workos`, `stack`.

---

## 5. Partner stack

| Partner | Where | Role | State |
| --- | --- | --- | --- |
| Convex | `convex/` | reactive DB, file storage, actions, realtime report | live |
| RodiumAI | `mastraAgents.ts` | LLM gateway for Mastra (`zai/glm-4.7-flash`) | live |
| Mastra | `mastraAgents.ts` | `clauseExtractor` · `clauseJudge` · `letterWriter` agents | live |
| Firecrawl | `firecrawlLaw.ts` | live scraping of the statute pages (15 sources) | live (credits at 0, seeded rules fallback) |
| Composio | `composio.ts`, `letterDeliveries.ts` | demand letter → draft in the tenant's own Gmail (Mode A) | fail-soft, needs `COMPOSIO_API_KEY` + Gmail auth config |
| Anchor Browser | `anchor.ts`, `hpdChecks.ts` | drives the NYC HPD portal for the landlord's open violations | fail-soft, needs `ANCHOR_API_KEY` |
| Supermemory | `supermemory.ts` | tenant memory and landlord history | live |
| AssemblyAI | `assemblyai.ts` | voice-note transcription | live |
| Treg | `treg.ts` | landlord footprint (MCP, `treg.web.search:free`) | live |
| WorkOS | `workos.ts`, `users.ts` | AuthKit sign-in, leases linked to `userId` | live |
| Sentry | `sentry.ts` | pipeline error reporting | DSN set |
| Revyl | `verify.config.ts`, `verify/example.mts` | golden-path web check (landing → sample report → $5,415 → letter) | configured, run needs Revyl login / `REVYL_API_KEY` |
| Entire | `.entire/settings.json` | session logging | declared |
| Git Cafe | `hackathon.md` | structured build log | declared |

---

## 6. Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build
npx convex dev     # push Convex functions to the dev deployment
```

Front-end deploy (Cloudflare Pages):

```bash
VITE_BASE="/" npm run build
npx wrangler pages deploy dist --project-name rentcourt --branch main
```

---

## 7. Environment variables (Convex deployment)

```
RODIUM_API_KEY        RODIUM_BASE_URL     AI_MODEL            AI_MODEL_LETTER
FIRECRAWL_API_KEY     SUPERMEMORY_API_KEY ASSEMBLYAI_API_KEY  SENTRY_DSN
TREG_TOKEN            WORKOS_API_KEY      WORKOS_CLIENT_ID
COMPOSIO_API_KEY      COMPOSIO_GMAIL_AUTH_CONFIG_ID           ANCHOR_API_KEY
```

Set with `npx convex env set NAME value`. The front-end only needs `VITE_CONVEX_URL` in `.env.local`.

Every partner fails soft: without a key, the deterministic rule engine and template letter still
complete the demo. Composio needs `COMPOSIO_API_KEY` plus a Gmail auth config id; Anchor needs
`ANCHOR_API_KEY`; both show a "connect / add key" state until then.

---

## 8. Testing

- Sample pipeline: 18 clauses → 7 findings → **$5,415 recoverable** → demand letter, ~30–60 s.
- Composio: once Gmail is linked, the demand letter is created as a draft in the tenant's own mailbox (Mode A).
- Anchor Browser: drives the NYC HPD portal for the landlord's open violation record.
- Real PDF upload: `leases.create` → `generateUploadUrl` → upload → `attachFile` → same 7 findings
  (pdf-parse runs in the Convex Node runtime).
- Firecrawl: all 29 rules get `rawMarkdown` + `fetchedAt` from their source page when credits are available; otherwise the seeded rules are used.
- WorkOS: sign-in creates a `users` row and attaches new leases to that `userId`.
- Treg: landlord check returns real NYC owner/violation results for Maple Holdings LLC.
- Supermemory: memory document saved and a Supermemory id is returned.
- AssemblyAI: voice-note upload is transcribed end to end.

---

## 9. Design

Retro pixel / comic style: Bungee + VT323 + Space Grotesk, 3–4px black borders, hard pixel
shadows (`4px 4px 0 #000`), square corners, yellow accent `hsl(47 100% 58%)`. Utility classes
`.btn-pixel`, `.comic-panel`, `.scanlines`, `.pixel-grid`. Tokens in `src/index.css` and
`tailwind.config.js`; icons are inline SVG (`src/components/Icon.tsx`).
