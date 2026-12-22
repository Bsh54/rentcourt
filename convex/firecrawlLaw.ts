"use node";

/**
 * RentCourt — Firecrawl law refresh.
 *
 * Fetches the LIVE text of every New York statute page we cite
 * (nysenate.gov: GOL § 7-108, RPL § 238-a, RPL § 235-b) with Firecrawl and
 * stores the markdown on the rule row. So the rulebook is never older than the
 * last refresh — and every citation links to the page it came from.
 */

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";
import Firecrawl from "@mendable/firecrawl-js";
import { NY_RULES } from "./rulesData";

export const refreshRules = action({
  args: { city: v.optional(v.string()) },
  handler: async (ctx) => {
    const apiKey = process.env.FIRECRAWL_API_KEY;
    if (!apiKey) {
      return { ok: false, fetched: 0, reason: "FIRECRAWL_API_KEY not set — seed rules used" };
    }

    let fetched = 0;
    const errors: string[] = [];

    try {
      const app: any = new (Firecrawl as any)({ apiKey });

      for (const rule of NY_RULES) {
        try {
          const doc: any = await app.scrape(rule.sourceUrl, {
            formats: ["markdown"],
          });
          const markdown: string =
            (doc && (doc.markdown || doc.data?.markdown)) || "";
          if (markdown.length > 50) {
            await ctx.runMutation(api.rules.upsert, {
              key: rule.key,
              rawMarkdown: markdown.slice(0, 12000),
              fetchedAt: Date.now(),
            });
            fetched++;
          }
        } catch (err: any) {
          errors.push(`${rule.key}: ${err?.message ?? "scrape failed"}`);
        }
      }
    } catch (err: any) {
      return { ok: false, fetched, reason: err?.message ?? "firecrawl init failed" };
    }

    return { ok: fetched > 0, fetched, errors };
  },
});
