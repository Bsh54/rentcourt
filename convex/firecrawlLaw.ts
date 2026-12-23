"use node";

/**
 * RentCourt — Firecrawl law refresh.
 *
 * Fetches the LIVE text of every New York statute page we cite (nysenate.gov
 * and the NYC Housing Maintenance Code PDF) with Firecrawl and stores the
 * markdown on each rule row. 15 unique sources cover all 29 rules. So the
 * rulebook is never older than the last refresh, and every citation links to
 * the page it came from.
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
      return { ok: false, fetched: 0, reason: "FIRECRAWL_API_KEY not set, seed rules used" };
    }

    // Group rules by source URL so each statute page is scraped once.
    const byUrl = new Map<string, typeof NY_RULES>();
    for (const rule of NY_RULES) {
      const list = byUrl.get(rule.sourceUrl) ?? [];
      list.push(rule);
      byUrl.set(rule.sourceUrl, list);
    }

    let fetched = 0;
    const errors: string[] = [];
    const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

    try {
      const app: any = new (Firecrawl as any)({ apiKey });

      for (const [url, rules] of byUrl) {
        let doc: any = null;
        let lastErr: any = null;
        for (let attempt = 0; attempt < 3 && !doc; attempt++) {
          try {
            doc = await app.scrape(url, { formats: ["markdown"] });
          } catch (err: any) {
            lastErr = err;
            const msg = String(err?.message ?? err);
            // Firecrawl free tier rate-limits at ~10 scrapes/min: wait it out.
            await sleep(/429|rate\s*limit/i.test(msg) ? 20000 : 1500);
          }
        }
        if (!doc) {
          errors.push(`${url}: ${lastErr?.message ?? "scrape failed"}`);
          continue;
        }
        const markdown: string =
          (doc && (doc.markdown || doc.data?.markdown)) || "";
        if (markdown.length > 50) {
          const now = Date.now();
          for (const rule of rules) {
            await ctx.runMutation(api.rules.upsert, {
              key: rule.key,
              rawMarkdown: markdown.slice(0, 12000),
              fetchedAt: now,
            });
          }
          fetched++;
        }
        await sleep(1200);
      }
    } catch (err: any) {
      return { ok: false, fetched, reason: err?.message ?? "firecrawl init failed" };
    }

    return { ok: fetched > 0, fetched, errors };
  },
});
