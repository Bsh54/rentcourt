# RentCourt — reprise (session 2, 23 déc 2026)

## Clés désormais toutes SET dans Convex (deployment expert-marten-823)
```
ASSEMBLYAI_API_KEY        = <set in Convex>
SUPERMEMORY_API_KEY       = <set in Convex>
TREG_TOKEN                = <set in Convex>
WORKOS_API_KEY            = <set in Convex>
WORKOS_CLIENT_ID          = <set in Convex>
SENTRY_DSN                = <set in Convex>
PHOTON_API_KEY            = <set in Convex>
PHOTON_PROJECT_ID         = <set in Convex>
PHOTON_WEBHOOK_SECRET     = <set in Convex>
PHOTON_WEBHOOK_URL        = <set in Convex>
```
(+ déjà : RODIUM_API_KEY, RODIUM_BASE_URL, AI_MODEL=anthropic/claude-haiku-4-5-20251001, AI_MODEL_LETTER=anthropic/claude-sonnet-4-6, FIRECRAWL_API_KEY, HEDRA_API_KEY)

Comptes créés (Google shadrakbsh@gmail.com) : AssemblyAI, Supermemory (workspace RentCourt), Treg (clé team), WorkOS (team RentCourt), Sentry (org rentcourt, projet rentcourt créé via API, DSN ci-dessus), Photon (org Shadrak's Org, projet RentCourt pho_prj_…, API key "RentCourt server", webhook destination "RentCourt Convex webhook" pho_whd_01mag5wg3ben8sqab3tpmqj0ar → URL convex.site/photon/webhook, événement message.received).
Sentry tokens API créés (2 personal tokens) : <sentry-token> (Project+Org Admin, utilisé pour créer projet) et <sentry-token> (Org Admin).

## Code modifié localement (NON ENCORE déployé sur Convex — il faut lancer `npx convex dev --once`)
- `convex/treg.ts` RÉÉCRIT : appelle Treg MCP `tools/call` → `call` avec endpoint `anyapi.google.search_100` (MAUVAIS : renvoie 502 ReadTimeout à chaque essai).
  → DÉCOUVERT : il faut utiliser `serper.web.search` (provider Serper, $0.001/call, works 0.8544, params à confirmer via catalog_get, très probablement `{q: "..."}`). Le fichier treg.ts doit être changé pour `SEARCH_ENDPOINT = "serper.web.search"` et les params `{ q: query }`.
  → Le reste du flow treg.ts est OK (Bearer token, parse MCP/SSE, save landlordChecks status ok/error/not_configured, timeout 60s via AbortSignal.timeout).
- `convex/supermemory.ts` réécrit pour API v5 : POST https://api.supermemory.ai/ns/{namespace}/document {content} → {id} (testé OK en curl). Namespace = lease.userId ?? "demo".
- `convex/assemblyai.ts` réécrit : args {leaseId, storageId}; ctx.storage.getUrl(storageId) → AssemblyAI → voiceNotes.patch.
- `convex/schema.ts` + `landlordChecks.ts`, `memories.ts`, `voiceNotes.ts`, `src/components/VoiceNoteCard.tsx`, Report/LiveReport/reportData/types déjà commités (commit 41f48a3) et déployés UI.
- `convex/stack.ts` : rodium ajouté, assemblyai path corrigé.

## Vérifié
- Supermemory v5 : curl POST /ns/demo/document → 200 (id).
- AssemblyAI clé : dashboard OK ; action pas encore testée avec la vraie clé (avant le key c'était "not set"). À tester via upload audio Convex → transcribeVoiceNote.
- Sentry : projet créé via API (POST /api/0/teams/rentcourt/rentcourt/projects/), DSN récupéré via /api/0/projects/rentcourt/rentcourt/keys/.
- Photon : dashboard OK, projet+clé+webhook configurés, env set. Le composant @photon-ai/convex lit PHOTON_API_KEY, PHOTON_PROJECT_ID, PHOTON_WEBHOOK_SECRET, PHOTON_WEBHOOK_URL ; routes enregistrées /photon/webhook via http.ts. Pas encore testé en réel (pas de numéro de téléphone vérifié ; l'utilisateur avait cliqué "Not now" sur la vérification du numéro).
- Treg balance team : $1.00. Endpoint google search_100 502. Serper pas encore testé.

## TODO IMMÉDIAT
1. `convex/treg.ts` → remplacer `SEARCH_ENDPOINT` par `"serper.web.search"` + params `{ q: query }` (vérifier via catalog_get; si pas sûr essayer `call` avec {q}).
2. `npx convex dev --once` (déploie treg/supermemory/assemblyai).
3. Tester : `node scripts/test-extras.mjs` (créer un nouveau lease sample) → vérifier landlordChecks status ok, memories status saved (id supermemory), puis tester voice note (scripts/test-voice.mjs) → voiceNotes ready + transcript.
4. Vérifier Sentry : envoyer un event (ou provoquer captureError) ; vérifier Hedra si wallet recharge ($0.73/video, wallet $0).
5. Rebuild frontend si besoin : `$env:VITE_BASE='/'; npm run build; npx wrangler pages deploy dist --project-name rentcourt --branch main --commit-dirty=true` ; git -c http.sslVerify=false commit/push ; mettre à jour hackathon.md/README.
6. Reste : WorkOS login UI (AuthKit redirect URI à configurer dans dashboard), Photon numéro à vérifier, Hedra top-up, démo vidéo 30s, soumission avant dim 27 déc 23:59 PT.

## Scripts utiles
- `scripts/test-live.mjs` (sample + findings), `scripts/test-extras.mjs` (landlordCheck/memory/voiceNotes), `scripts/test-voice.mjs` (upload wav + action assemblyai).
- BrowserSkill : instance d3f68157 ; session courante iezq (Photon dashboard).
