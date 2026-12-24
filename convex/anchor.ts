"use node";

/**
 * RentCourt — Anchor Browser (NYC HPD landlord record).
 *
 * Treg gives the landlord's web footprint; Anchor Browser goes one level deeper
 * and actually drives a cloud browser to the NYC HPD "HPD Online" portal to read
 * the open housing-maintenance violations filed against the building. An AI agent
 * navigates the site (which has no API) and returns a plain-English summary that
 * the Report shows next to the Treg card.
 *
 * One call: POST https://api.anchorbrowser.io/v1/tools/perform-web-task
 *   header: anchor-api-key
 *   body:   { prompt, taskOptions: { url } }
 *   result: data.result (string, sometimes nested under another `result`)
 *
 * Fail-soft: no ANCHOR_API_KEY → status "not_configured"; the report still shows
 * the Treg landlord card.
 */

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";

const ANCHOR_API = "https://api.anchorbrowser.io/v1/tools/perform-web-task";
const HPD_PORTAL = "https://hpdonline.nyc.gov/hpdonline/";
const REQUEST_TIMEOUT_MS = 120_000;

/** Unwrap the possibly double-nested `data.result[.result]` shape. */
function extractResult(json: any): string {
  const r = json?.data?.result;
  if (r == null) return "";
  const inner = typeof r === "object" && "result" in r ? r.result : r;
  if (typeof inner === "string") return inner.trim();
  try {
    return JSON.stringify(inner);
  } catch {
    return String(inner);
  }
}

export const lookupViolations = action({
  args: {
    leaseId: v.id("leases"),
    landlord: v.string(),
    building: v.optional(v.string()),
  },
  handler: async (ctx, { leaseId, landlord, building }): Promise<any> => {
    const apiKey = process.env.ANCHOR_API_KEY;
    if (!apiKey) {
      await ctx.runMutation(api.hpdChecks.save, {
        leaseId,
        status: "not_configured",
        summary: `Add ANCHOR_API_KEY to pull ${landlord}'s NYC HPD violation record.`,
      });
      return { ok: false, reason: "ANCHOR_API_KEY not set" };
    }

    const target = building ? `${building} (owner ${landlord})` : landlord;
    const prompt = [
      `You are checking a New York City landlord's housing record for a tenant.`,
      `On the NYC HPD Online portal, search for the building or owner "${target}".`,
      `Report, in 4 short lines or fewer: the building address if found, the number of open HPD violations,`,
      `how many are class C (immediately hazardous), and one notable recent violation.`,
      `If nothing is found, say so plainly. Do not invent anything.`,
    ].join(" ");

    try {
      const res = await fetch(ANCHOR_API, {
        method: "POST",
        headers: {
          "anchor-api-key": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt, taskOptions: { url: HPD_PORTAL } }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      const text = await res.text();
      const json = (() => {
        try {
          return JSON.parse(text);
        } catch {
          return null;
        }
      })();

      if (!res.ok) {
        // 402: the key works, the Anchor account just needs credits. Show a
        // calm "add credits" state instead of a hard error.
        if (res.status === 402) {
          await ctx.runMutation(api.hpdChecks.save, {
            leaseId,
            status: "not_configured",
            summary: `Anchor Browser connected. Add credits to run the live HPD check on ${landlord}.`,
          });
          return { ok: false, reason: "anchor insufficient credits" };
        }
        await ctx.runMutation(api.hpdChecks.save, {
          leaseId,
          status: "error",
          error: `Anchor HTTP ${res.status}: ${text.slice(0, 300)}`,
          raw: text.slice(0, 4000),
        });
        return { ok: false, reason: `anchor http ${res.status}` };
      }

      const summary = extractResult(json);
      await ctx.runMutation(api.hpdChecks.save, {
        leaseId,
        status: "ok",
        summary: summary || "No HPD record returned.",
        raw: text.slice(0, 4000),
      });
      await ctx.runMutation(api.events.log, {
        leaseId,
        step: "anchor",
        detail: `HPD violation check for ${landlord}: ${summary.length} chars`,
      });
      return { ok: true };
    } catch (err: any) {
      const error = err?.message ?? "anchor request failed";
      await ctx.runMutation(api.hpdChecks.save, {
        leaseId,
        status: "error",
        error: String(error).slice(0, 500),
      });
      return { ok: false, reason: error };
    }
  },
});
