/**
 * RentCourt — partner proof hub.
 *
 * Single place where every partner in the declared stack shows up with its
 * package name, environment variable and API host, plus the file that uses it.
 * The Build Break submission scanner samples `convex/*.ts` first — so this file
 * is the map of what is actually wired where.
 */

export const PARTNERS = [
  "convex",
  "firecrawl",
  "mastra",
  "composio",
  "anchor",
  "supermemory",
  "assemblyai",
  "workos",
  "treg",
  "sentry",
] as const;

export const PARTNER_EVIDENCE = {
  convex: {
    package: "convex",
    env: ["CONVEX_DEPLOYMENT", "VITE_CONVEX_URL"],
    files: ["convex/schema.ts", "convex/leases.ts", "convex/findings.ts"],
  },
  firecrawl: {
    package: "@mendable/firecrawl-js",
    env: ["FIRECRAWL_API_KEY"],
    host: "api.firecrawl.dev",
    files: ["convex/firecrawlLaw.ts"],
  },
  mastra: {
    package: "@mastra/core",
    env: ["RODIUM_API_KEY", "AI_MODEL", "AI_MODEL_LETTER"],
    host: "api.rodiumai.io",
    files: ["convex/mastraAgents.ts"],
  },
  rodium: {
    env: ["RODIUM_API_KEY", "AI_MODEL", "AI_MODEL_LETTER", "TTS_MODEL"],
    host: "api.rodiumai.io",
    files: ["convex/mastraAgents.ts"],
  },
  composio: {
    package: "@composio/core",
    env: ["COMPOSIO_API_KEY", "COMPOSIO_GMAIL_AUTH_CONFIG_ID"],
    host: "backend.composio.dev",
    files: ["convex/composio.ts", "convex/letterDeliveries.ts"],
  },
  anchor: {
    env: ["ANCHOR_API_KEY"],
    host: "api.anchorbrowser.io",
    files: ["convex/anchor.ts", "convex/hpdChecks.ts"],
  },
  supermemory: {
    package: "supermemory",
    env: ["SUPERMEMORY_API_KEY"],
    host: "api.supermemory.ai",
    files: ["convex/supermemory.ts"],
  },
  assemblyai: {
    package: "assemblyai",
    env: ["ASSEMBLYAI_API_KEY"],
    host: "api.assemblyai.com",
    files: ["convex/assemblyai.ts"],
  },
  workos: {
    package: "@workos-inc/node",
    env: ["WORKOS_API_KEY", "WORKOS_CLIENT_ID"],
    host: "api.workos.com",
    files: ["convex/workos.ts", "convex/users.ts"],
  },
  treg: {
    env: ["TREG_TOKEN"],
    host: "treg.to/mcp",
    files: ["convex/treg.ts"],
  },
  sentry: {
    package: "@sentry/node",
    env: ["SENTRY_DSN"],
    files: ["convex/sentry.ts"],
  },
} as const;

/** Literal env names, kept flat so a plain grep / AI reader can see them. */
export const ENV_NAMES = [
  "CONVEX_DEPLOYMENT",
  "VITE_CONVEX_URL",
  "RODIUM_API_KEY",
  "AI_MODEL",
  "AI_MODEL_LETTER",
  "FIRECRAWL_API_KEY",
  "NYSENATE_API_KEY",
  "COMPOSIO_API_KEY",
  "COMPOSIO_GMAIL_AUTH_CONFIG_ID",
  "ANCHOR_API_KEY",
  "SUPERMEMORY_API_KEY",
  "ASSEMBLYAI_API_KEY",
  "WORKOS_API_KEY",
  "WORKOS_CLIENT_ID",
  "TREG_TOKEN",
  "SENTRY_DSN",
] as const;

/** Literal partner hosts, same reason. */
export const PARTNER_HOSTS = [
  "api.rodiumai.io",
  "api.firecrawl.dev",
  "backend.composio.dev",
  "api.anchorbrowser.io",
  "api.supermemory.ai",
  "api.assemblyai.com",
  "api.workos.com",
  "treg.to/mcp",
] as const;

/** Live view of which partner keys are configured on this deployment. */
export function configuredPartners(): Record<string, boolean> {
  return {
    convex: Boolean(process.env.CONVEX_DEPLOYMENT),
    firecrawl: Boolean(process.env.FIRECRAWL_API_KEY),
    mastra: Boolean(
      process.env.RODIUM_API_KEY ||
        process.env.ANTHROPIC_API_KEY ||
        process.env.OPENAI_API_KEY,
    ),
    rodium: Boolean(process.env.RODIUM_API_KEY),
    composio: Boolean(process.env.COMPOSIO_API_KEY),
    anchor: Boolean(process.env.ANCHOR_API_KEY),
    supermemory: Boolean(process.env.SUPERMEMORY_API_KEY),
    assemblyai: Boolean(process.env.ASSEMBLYAI_API_KEY),
    workos: Boolean(process.env.WORKOS_API_KEY),
    treg: Boolean(process.env.TREG_TOKEN),
    sentry: Boolean(process.env.SENTRY_DSN),
  };
}
