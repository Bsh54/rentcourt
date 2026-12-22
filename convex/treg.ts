"use node";

/**
 * RentCourt — Treg landlord footprint.
 *
 * Before the tenant signs, Treg's MCP server is queried with the landlord /
 * building name: how many units, how many open violations, complaint history.
 * The result is PERSISTED per lease (landlordChecks) so the Report can show a
 * "Landlord check" card — and it degrades honestly when TREG_TOKEN is missing.
 */

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";

const TREG_MCP_URL = "https://treg.to/mcp";

/** MCP responses are sometimes JSON, sometimes SSE ("event: message\ndata: …"). */
function parseMcpBody(text: string): any {
  try {
    return JSON.parse(text);
  } catch {
    /* fall through to SSE parsing */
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

/** Pull a readable summary out of the JSON-RPC tool result. */
function summarize(payload: any): string {
  const content = payload?.result?.content ?? payload?.content;
  if (Array.isArray(content)) {
    const text = content
      .filter((c: any) => c?.type === "text" && typeof c.text === "string")
      .map((c: any) => c.text)
      .join("\n")
      .trim();
    if (text) return text.slice(0, 1200);
  }
  if (payload?.result !== undefined) {
    return JSON.stringify(payload.result).slice(0, 1200);
  }
  if (payload?.raw_text) return String(payload.raw_text).slice(0, 1200);
  return JSON.stringify(payload).slice(0, 1200);
}

export const lookupLandlord = action({
  args: { leaseId: v.id("leases"), name: v.string() },
  handler: async (ctx, { leaseId, name }) => {
    const token = process.env.TREG_TOKEN;

    if (!token) {
      await ctx.runMutation(api.landlordChecks.save, {
        leaseId,
        status: "not_configured",
        summary: `Treg not connected yet — add TREG_TOKEN to look up ${name}.`,
      });
      return { ok: false, reason: "TREG_TOKEN not set", results: null as unknown };
    }

    try {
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
          params: {
            name: "search_landlords",
            arguments: { query: name },
          },
        }),
      });

      const text = await res.text();
      const results = parseMcpBody(text);

      if (!res.ok) {
        const error = `Treg HTTP ${res.status}: ${text.slice(0, 200)}`;
        await ctx.runMutation(api.landlordChecks.save, {
          leaseId,
          status: "error",
          error,
          raw: text.slice(0, 4000),
        });
        return { ok: false, reason: error, results };
      }

      const summary = summarize(results);
      await ctx.runMutation(api.landlordChecks.save, {
        leaseId,
        status: "ok",
        summary,
        raw: text.slice(0, 4000),
      });
      await ctx.runMutation(api.events.log, {
        leaseId,
        step: "treg",
        detail: `Treg landlord lookup for ${name} — ${summary.length} chars`,
      });
      return { ok: true, results };
    } catch (err: any) {
      const error = err?.message ?? "treg request failed";
      await ctx.runMutation(api.landlordChecks.save, {
        leaseId,
        status: "error",
        error,
      });
      return { ok: false, reason: error, results: null };
    }
  },
});
