# RentCourt — Know what you're signing.

Lease review for New York renters. Drop in a PDF lease → we fetch NY tenant law, read every
clause, cite the statute each one breaks, price what it costs you, write the letter to send,
and record a 30-second avatar summary.

Built for **Build Break** (Convex hackathon, deadline **Sun Dec 27, 23:59 PT**).

## What's in the box right now

This is the **front-end prototype**, fully clickable, with the sample NYC lease hard-coded in
`src/data/sample.ts`:

| Screen | File | What it does |
| --- | --- | --- |
| Landing | `src/components/Landing.tsx` | Hero, 4-step "How it works", live sample output, features, audience, FAQ, yellow CTA band, footer |
| Analyzing | `src/components/Analyzing.tsx` | 6-step pipeline animation (~6 s) then hands off to the report |
| Report | `src/components/Report.tsx` | Verdict panel ($5,415 recoverable), 7 finding cards with citations, OK clauses, demand letter (copy / download), 30 s avatar video card with captions |

Design system copied from `comiccreator.ai`: Bungee + VT323 + Space Grotesk, 3–4px black
borders, hard pixel shadows (`4px 4px 0 #000`), square corners, yellow accent `hsl(47 100% 58%)`,
`.btn-pixel`, `.comic-panel`, `.scanlines`, `.pixel-grid`. Tokens live in `src/index.css` and
`tailwind.config.js`.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build
```

## Demo flow (what a judge sees in 30 s)

1. Land on hero → click **See a sample report** (or the header "Sample report")
2. Report opens: **$5,415 recoverable · 7 violations / 18 clauses**
3. Clause 4 (deposit 2 months → NY GOL § 7-108(1-a)) — $2,300
   Clause 15 (waive repairs → NY RPL § 235-b) — $1,200
   Clause 12 (deposit return 60 days → GOL § 7-108) — $1,000
   Clause 9 (late fee 10%/day → RPL § 238-a(2)) — $200
4. Copy letter → Play video

## Backend — Convex (wired)

Live: **https://rentcourt.pages.dev** (Cloudflare Pages) · Convex deployment: `https://expert-marten-823.convex.cloud` (`.env.local` → `VITE_CONVEX_URL`).

```
convex/
  schema.ts          users · leases · clauses · rules · findings · letters · profiles · videos · events
  stack.ts           partner proof hub (packages, env names, hosts, files)
  analyze.ts         the pipeline action: PDF → text → clauses → judge → letter → video/profile
  judge.ts           deterministic NY rule engine (7 findings, $5,415) + clause splitter + letter
  rulesData.ts       29 NY rules with citations (GOL § 7-108, RPL § 238-a, RPL § 235-b, NYC Admin Code § 27-2029 …)
  mastraAgents.ts    Mastra: clauseExtractor · clauseJudge · letterWriter — LLM via the RodiumAI gateway (Claude Haiku 4.5 / Sonnet 4.6)
  firecrawlLaw.ts    Firecrawl refresh of the live nysenate.gov statute pages
  hedra.ts           Hedra v3 avatar recap video (Rodium TTS narration → /files upload → hedra-avatar job → poll)
  photon.ts / http.ts / agent.ts   Photon iMessage bot (Convex component, webhook, reply handler)
  supermemory.ts     Supermemory tenant profile
  assemblyai.ts      voice-note transcription
  workos.ts          WorkOS AuthKit authorization URL
  treg.ts            Treg landlord footprint lookup
  sentry.ts          Sentry error reporting
```

Flow: **Upload PDF** or **See a sample report** → `leases.startSample` / `create+generateUploadUrl+attachFile`
→ `analyzeLease` runs → the Analyzing screen reads `leases.get` + `events` live → when status is
`done` the Report screen reads `leases.get`, `findings.listByLease`, `clauses.listByLease`,
`letters.getByLease`, `videos.getByLease` in realtime (poll-free Convex subscriptions).

Tested end-to-end against the deployment: sample (18 clauses → 7 findings → $5,415 → letter, ~35 s)
and a real PDF upload (pdf-parse v1 in the Convex Node runtime) both return the same 7 findings.
With the live keys, the Mastra agent (RodiumAI Claude) explains the findings and writes the demand letter
is written by Sonnet 4.6, and Firecrawl refreshes the 5 nysenate.gov statute pages (`rawMarkdown` +
`fetchedAt`). Without partner keys every integration fails soft (deterministic engine + template letter).

## Next

- [x] Add partner API keys (`npx convex env set ...`): RODIUM_API_KEY (+ AI_MODEL), FIRECRAWL_API_KEY, HEDRA_API_KEY
- [x] Deploy front-end → https://rentcourt.pages.dev
- [x] Public GitHub repo + `hackathon.md` (`### Before Build Break`) + `verify.config.ts` (Revyl) + `.entire/settings.json`
- [x] Add remaining keys: SUPERMEMORY, ASSEMBLYAI, WORKOS, TREG, SENTRY, PHOTON
- [ ] WorkOS login UI + Photon phone number (keys/webhook set)
- [ ] Top up Hedra API wallet ($0.73 / video) → avatar mp4 renders
- [ ] 30 s demo video, submit before Sun Dec 27 23:59 PT

## Stack declared

Convex · Firecrawl · Mastra · Hedra · Photon · Supermemory · AssemblyAI · WorkOS · Treg · Sentry ·
Revyl · Entire · Instabox · Anchor Browser · Daytona · Composio · Git Cafe

AI gateway: RodiumAI (`api.rodiumai.io` — Claude Haiku 4.5 / Sonnet 4.6 + TTS).
