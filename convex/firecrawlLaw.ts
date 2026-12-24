"use node";

/**
 * RentCourt — live law refresh, with our own fallback.
 *
 * The 29 rules each cite a primary-source page (nysenate.gov and the NYC
 * Housing Maintenance Code PDF). We keep the live text of those pages in our
 * own `rules` table so the rulebook is never older than the last refresh and
 * every citation links to the page it came from.
 *
 * Ways to get that text, tried in order per source:
 *   1. Firecrawl (clean markdown) when a key with credits is available.
 *   2. For NY State statutes (nysenate.gov), the official NY Senate
 *      OpenLegislation API (JSON, free key, no bot challenge) — nysenate's web
 *      pages block scrapers, the API does not.
 *   3. A direct fetch of the .gov page ourselves (browser headers for HTML,
 *      pdf-parse for the NYC Housing Maintenance Code PDF).
 * Steps 2 and 3 are OUR base: they do not depend on any third-party credit, so
 * the live law keeps refreshing even when Firecrawl is at 0.
 *
 * 15 unique sources cover all 29 rules; each is fetched once and its text is
 * written to every rule that cites it, with `source` recording where it came
 * from.
 */

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";
import Firecrawl from "@mendable/firecrawl-js";
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import { NY_RULES } from "./rulesData";

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const BROWSER_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
};

/** Strip an HTML page down to readable text. */
function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_m, n) => {
      try {
        return String.fromCharCode(parseInt(n, 10));
      } catch {
        return " ";
      }
    })
    .replace(/\s+/g, " ")
    .trim();
}

/** Firecrawl markdown, or null when the key is missing / out of credits / failing. */
async function viaFirecrawl(apiKey: string | undefined, url: string): Promise<string | null> {
  if (!apiKey) return null;
  try {
    const app: any = new (Firecrawl as any)({ apiKey });
    const doc: any = await app.scrape(url, { formats: ["markdown"] });
    const markdown: string = (doc && (doc.markdown || doc.data?.markdown)) || "";
    return markdown.length > 50 ? markdown : null;
  } catch {
    return null;
  }
}

/**
 * NY Senate OpenLegislation API — the official source for NY State statute
 * text. Parses the lawId + section from a nysenate.gov URL and returns the
 * section text. Null when there is no key or the section is not found.
 */
async function viaOpenLegislation(url: string): Promise<string | null> {
  const key = process.env.NYSENATE_API_KEY;
  if (!key) return null;
  const m = url.match(/legislation\/laws\/([A-Za-z]+)\/([^/?#]+)/);
  if (!m) return null;
  const lawId = m[1].toUpperCase();
  const locationId = m[2];
  try {
    const res = await fetch(
      `https://legislation.nysenate.gov/api/3/laws/${lawId}/${encodeURIComponent(locationId)}?key=${key}`,
      { signal: AbortSignal.timeout(40_000) },
    );
    if (!res.ok) return null;
    const json: any = await res.json();
    const text: string = String(json?.result?.text ?? "").trim();
    return text.length > 100 ? text : null;
  } catch {
    return null;
  }
}

/** Our own fetch of the .gov page: pdf-parse for a PDF, browser-header fetch for HTML. */
async function viaDirect(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: BROWSER_HEADERS,
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok) return null;
    if (/\.pdf($|\?)/i.test(url)) {
      const buf = Buffer.from(await res.arrayBuffer());
      const parsed: any = await (pdfParse as any)(buf);
      const text = String(parsed?.text ?? "").trim();
      return text.length > 200 ? text : null;
    }
    const html = await res.text();
    const text = htmlToText(html);
    return text.length > 200 ? text : null;
  } catch {
    return null;
  }
}

export const refreshRules = action({
  args: { city: v.optional(v.string()) },
  handler: async (ctx): Promise<any> => {
    const apiKey = process.env.FIRECRAWL_API_KEY;

    // Group rules by source URL so each page is fetched once.
    const byUrl = new Map<string, typeof NY_RULES>();
    for (const rule of NY_RULES) {
      const list = byUrl.get(rule.sourceUrl) ?? [];
      list.push(rule);
      byUrl.set(rule.sourceUrl, list);
    }

    let fetched = 0;
    const counts: Record<string, number> = { firecrawl: 0, openleg: 0, direct: 0 };
    const errors: string[] = [];
    const isNysenate = (u: string) => /nysenate\.gov/i.test(u);

    for (const [url, rules] of byUrl) {
      let text: string | null = await viaFirecrawl(apiKey, url);
      let source = "firecrawl";

      // NY State statutes: official OpenLegislation API before any scrape.
      if (!text && isNysenate(url)) {
        text = await viaOpenLegislation(url);
        source = "openleg";
      }
      // NYC PDF and anything else: fetch it ourselves.
      if (!text) {
        text = await viaDirect(url);
        source = "direct";
      }

      if (text) {
        const now = Date.now();
        for (const rule of rules) {
          await ctx.runMutation(api.rules.upsert, {
            key: rule.key,
            rawMarkdown: text.slice(0, 12000),
            fetchedAt: now,
            source,
          });
        }
        fetched++;
        counts[source] = (counts[source] ?? 0) + 1;
      } else {
        errors.push(`${url}: no text from firecrawl, openleg or direct`);
      }

      await sleep(600); // be polite to the source
    }

    return { ok: fetched > 0, fetched, counts, errors };
  },
});
