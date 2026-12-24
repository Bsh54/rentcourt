"use node";

/**
 * RentCourt — Treg landlord check.
 *
 * Treg (https://treg.to) is an MCP server that catalogs thousands of APIs.
 * We call its routed web search endpoint `treg.web.search:free` to pull the
 * landlord's public footprint (building violations, owner records, lawsuits…)
 * for the landlord named on the lease. The result is persisted per lease
 * (landlordChecks) so the Report shows a "Landlord check" card.
 *
 * Treg auth: `Authorization: Bearer <TREG_TOKEN>` (per-org token).
 */

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";

const TREG_MCP_URL = "https://treg.to/mcp";
// Treg's routed web search (picks the best provider, has a free daily tier).
// Params: { q } — see https://treg.to/skill.md
const SEARCH_ENDPOINT = "treg.web.search:free";
const REQUEST_TIMEOUT_MS = 60_000;

/** MCP responses are sometimes JSON, sometimes SSE ("event: message\ndata: …"). */
function parseMcpBody(text: string): any {
  try {
    return JSON.parse(text);
  } catch {
    /* SSE below */
  }
  const dataLines = text
    .split(/\r?\n/)
    .filter((l) => l.startsWith("data:"))
    .map((l) => l.slice(5).trim())
    .filter(Boolean);
  for (const line of dataLines.reverse()) {
    try {
      return JSON.parse(line);
    } catch {
      /* keep trying */
    }
  }
  return { raw_text: text };
}

/** JSON-RPC tools/call with a hard timeout. */
async function tregCall(
  token: string,
  toolName: string,
  toolArgs: Record<string, unknown>,
): Promise<{ ok: boolean; payload: any; text: string; status: number }> {
  const res = await fetch(TREG_MCP_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: toolName, arguments: toolArgs },
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const text = await res.text();
  const payload = parseMcpBody(text);
  return { ok: res.ok, payload, text, status: res.status };
}

/** Pull a readable text out of the JSON-RPC tool result. */
function extractText(payload: any): string {
  const content = payload?.result?.content ?? payload?.content;
  if (Array.isArray(content)) {
    const text = content
      .filter((c: any) => c?.type === "text" && typeof c.text === "string")
      .map((c: any) => c.text)
      .join("\n")
      .trim();
    if (text) return text;
  }
  if (payload?.error) {
    return typeof payload.error === "string"
      ? payload.error
      : (payload.error.message ?? JSON.stringify(payload.error));
  }
  if (payload?.result !== undefined) return JSON.stringify(payload.result);
  if (payload?.raw_text) return String(payload.raw_text);
  return JSON.stringify(payload);
}

/** Turn the Treg answer into a short, readable digest for the Report card. */
function digest(raw: string): string {
  // A rate-limit or upstream error comes back as a status JSON, not results.
  // Show a clean line instead of dumping the raw object into the report.
  if (/"status"\s*:\s*(429|5\d\d|4\d\d)/.test(raw) || /rate.?limit|retry_after/i.test(raw)) {
    return "Landlord records are busy right now (rate limited). Try again in a moment.";
  }
  // Treg returns a JSON string: { status, endpoint_id, cost_usd, body: { output: { results: [...] } } }
  try {
    const parsed = JSON.parse(raw);
    const items: any[] =
      parsed?.body?.output?.results ??
      parsed?.output?.results ??
      parsed?.results ??
      [];
    const rows = (Array.isArray(items) ? items : [])
      .slice(0, 4)
      .map((r: any) => {
        const title = String(r?.title ?? r?.name ?? "").trim();
        const snippet = String(r?.snippet ?? r?.description ?? "").trim();
        const url = String(r?.url ?? r?.link ?? "").trim();
        return [title, snippet].filter(Boolean).join(": ") + (url ? ` (${url})` : "");
      })
      .filter(Boolean);
    if (rows.length) {
      return rows.join("\n").slice(0, 1200);
    }
  } catch {
    /* fall through to raw text */
  }
  let cleaned = raw
    .replace(/\s+/g, " ")
    .replace(/\\n/g, " ")
    .replace(/\\"/g, '"')
    .trim();
  return cleaned.length > 1200 ? cleaned.slice(0, 1200) + "…" : cleaned;
}

export const lookupLandlord = action({
  args: { leaseId: v.id("leases"), name: v.string() },
  handler: async (ctx, { leaseId, name }): Promise<any> => {
    const token = process.env.TREG_TOKEN;

    if (!token) {
      await ctx.runMutation(api.landlordChecks.save, {
        leaseId,
        status: "not_configured",
        summary: `Treg not connected yet. Add TREG_TOKEN to look up ${name}.`,
      });
      return { ok: false, reason: "TREG_TOKEN not set" };
    }

    const query = `${name} New York landlord building violations`;

    try {
      const res = await tregCall(token, "call", {
        endpoint_id: SEARCH_ENDPOINT,
        params: { q: query },
        max_cost_usd: 0.05,
      });

      const text = extractText(res.payload);

      if (!res.ok || res.payload?.error) {
        const error = `Treg HTTP ${res.status}: ${text.slice(0, 300)}`;
        await ctx.runMutation(api.landlordChecks.save, {
          leaseId,
          status: "error",
          error,
          raw: res.text.slice(0, 4000),
        });
        return { ok: false, reason: error };
      }

      const summary = digest(text);
      await ctx.runMutation(api.landlordChecks.save, {
        leaseId,
        status: "ok",
        summary,
        raw: res.text.slice(0, 4000),
      });
      await ctx.runMutation(api.events.log, {
        leaseId,
        step: "treg",
        detail: `Treg landlord lookup for ${name}: ${summary.length} chars`,
      });
      return { ok: true };
    } catch (err: any) {
      const error = err?.message ?? "treg request failed";
      await ctx.runMutation(api.landlordChecks.save, {
        leaseId,
        status: "error",
        error,
      });
      return { ok: false, reason: error };
    }
  },
});
