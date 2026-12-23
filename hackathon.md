# Hackathon log

- **Project:** RentCourt
- **Event:** Build Break
- **What it does:** Upload a New York lease PDF, and RentCourt reads every clause against 29 New York tenant-law rules, cites the statute, prices each violation, writes the demand letter to send, records a 30-second avatar summary and follows up on iMessage.
- **Live app:** https://rentcourt.pages.dev
- **Repo:** https://github.com/Bsh54/rentcourt
- **Frontend:** Other
- **Convex deployment:** https://expert-marten-823.convex.cloud
- **Components:** @photon-ai/convex
- **Partner stack:** convex, workos, firecrawl, treg, photon, mastra, assemblyai, revyl, supermemory, entire, sentry, hedra
- **Convex features:** schema, indexes, queries, mutations, actions, HTTP actions, scheduled functions, file storage, realtime queries
- **Auth:** WorkOS
- **AI models:** zai/glm-4.7-flash
- **Started:** 2026-12-22T22:35:39Z
- **Last updated:** 2026-12-23T06:43:27Z

## Partner evidence

- **Convex:** schema, indexes, queries, mutations, actions, HTTP actions, scheduled functions, file storage, realtime report (`convex/schema.ts`, `convex/analyze.ts`, `convex/http.ts`, `convex/leases.ts`, `src/components/LiveReport.tsx`)
- **WorkOS:** AuthKit sign-in in the header, code exchange, leases linked to `userId` (`convex/workos.ts`, `convex/users.ts`, `src/App.tsx`, `src/components/Header.tsx`)
- **Firecrawl:** scrapes 15 live nysenate.gov and NYC Housing Maintenance Code pages into the 29-rule rulebook (`convex/firecrawlLaw.ts`)
- **Treg:** landlord footprint lookup through the Treg MCP server (`convex/treg.ts`, `.mcp.json`)
- **Photon:** iMessage bot via the `@photon-ai/convex` component, webhook route and turn handler (`convex/photon.ts`, `convex/http.ts`, `convex/agent.ts`, `convex/convex.config.ts`)
- **Mastra:** clause extraction, clause judging and demand-letter agents (`convex/mastraAgents.ts`)
- **AssemblyAI:** voice-note transcription (`convex/assemblyai.ts`)
- **Revyl:** build tooling, official `@revyl/verify` web config and golden-path script (`verify.config.ts`, `verify/example.mts`)
- **Supermemory:** tenant memory and landlord history (`convex/supermemory.ts`)
- **Entire:** build tooling, session logging (`.entire/settings.json`)
- **Sentry:** pipeline error capture with lease context (`convex/sentry.ts`)
- **Hedra:** avatar recap video through the Hedra v3 files and jobs API (`convex/hedra.ts`)

## Log

### before Build Break

No prior commits. The repository was created on 2026-12-22 for Build Break Week 2; the first commit is `ad0a9a2`.

### 2026-12-22 - ad0a9a2

Built RentCourt: a New York lease review app. Uploading a lease PDF (or the 18-clause sample lease) runs one Convex action that parses the PDF, extracts clauses, runs a deterministic NY rule engine plus Mastra agents, and writes the demand letter while the report streams live. Retro pixel UI and Cloudflare Pages deployment; partner modules wired fail-soft (`convex/`, `src/`, `verify.config.ts`, `.entire/settings.json`).

### 2026-12-22 - 3fdc30e

Live partner keys on the deployment: Mastra agents through the RodiumAI gateway, Firecrawl scraping the live nysenate.gov statute pages (`rawMarkdown` + `fetchedAt` stored on every rule), Hedra v3 avatar pipeline (Rodium TTS, `/files` upload, `hedra-avatar` job, polling), pixel avatar image at `/agent-avatar.png`.

### 2026-12-23 - 41f48a3

Visible partner artifacts in the report: Treg landlord-check card (real NYC owner and violation results via `treg.web.search:free`), Supermemory "We remember you" card, AssemblyAI voice-note recorder. Added `landlordChecks`, `memories` and `voiceNotes` tables with their clients (`convex/treg.ts`, `convex/supermemory.ts`, `convex/assemblyai.ts`, `src/components/VoiceNoteCard.tsx`).

### 2026-12-23 - e6a29f2

Remaining partner keys set on the deployment (Treg, Supermemory v5, AssemblyAI, WorkOS, Sentry, Photon). Photon component registered and its webhook route live (`convex/convex.config.ts`, `convex/http.ts`, `convex/agent.ts`).

### 2026-12-23 - 8b1ff13

UI polish: emoji replaced by an inline SVG icon set, em dashes removed from copy (`src/components/Icon.tsx`). Rulebook expanded to 29 cited New York rules with multi-finding judging, a new sample lease, and the LLM switched to `zai/glm-4.7-flash` with deterministic-first findings (`convex/rulesData.ts`, `convex/judge.ts`, `convex/analyze.ts`, `convex/mastraAgents.ts`).

### 2026-12-23 - 4e93254

WorkOS AuthKit wired end-to-end: `Sign in` button in the header, hosted AuthKit, `workos.completeLogin` exchanges the code, upserts the tenant in `users`, and every new lease is attached to that `userId` (`convex/workos.ts`, `convex/users.ts`, `src/App.tsx`, `src/components/Header.tsx`). Redirect URIs registered for the Pages site and localhost.

### 2026-12-23 - 1563e05

Verified the remaining partner paths: added `sentry.testEvent` and received one Sentry event (event id `880de76746b644db9a7563c88b862257`); ran an AssemblyAI voice note end to end (spoken WAV → transcript stored in `voiceNotes`); replaced the hand-written verify config with the official `@revyl/verify` web config and `verify/example.mts` golden-path script.

## Notes

- Firecrawl, RodiumAI, Supermemory, AssemblyAI, Treg and WorkOS are verified live end-to-end.
- Hedra accepts uploads and job submission; the API wallet is at $0.00, so submit returns `402 INSUFFICIENT_BALANCE` (a run costs $0.73 at 540p). The report falls back to the captioned script until the wallet is topped up.
- Photon is wired as the real `@photon-ai/convex` component (config, webhook, turn handler); the phone number still needs to be connected in the Photon dashboard to receive real texts.
- Firecrawl credits are currently at 0, so the live statute refresh falls back to the 29 seeded rules until the account is topped up.
- The Revyl check is the official `@revyl/verify` setup (web target, `verify/example.mts`); running it needs a Revyl login or `REVYL_API_KEY`.
- The sample lease is a realistic NYC lease written for the demo (Maple Apartments, Sara Doe); the same pipeline runs on any uploaded PDF.
