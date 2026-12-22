"use node";

/**
 * RentCourt — Treg landlord footprint.
 *
 * Before the tenant signs, Treg's MCP server is queried with the landlord /
 * building name: how many units, how many open violations, complaint history.
 * It runs as a best-effort lookup — a missing token never blocks the report.
 */

import { v } from "convex/values";
import { action } from "./_generated/server";

const TREG_MCP_URL = "https://treg.to/mcp";

export const lookupLandlord = action({
  args: { name: v.string() },
  handler: async (_ctx, { name }) => {
    const token = process.env.TREG_TOKEN;
    if (!token) return { ok: false, reason: "TREG_TOKEN not set", results: null as unknown };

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
      let results: unknown = text;
      try {
        results = JSON.parse(text);
      } catch {
        /* SSE or plain text answer — keep the raw string */
      }
      return { ok: res.ok, results };
    } catch (err: any) {
      return { ok: false, reason: err?.message ?? "treg request failed", results: null };
    }
  },
});
