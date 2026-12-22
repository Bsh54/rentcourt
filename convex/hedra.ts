"use node";

/**
 * RentCourt — Hedra avatar video.
 *
 * The report already has the script (4 sentences, derived from the findings).
 * This action asks Hedra to render it as a 30-second avatar recap video and
 * stores the job on the lease so the report can poll it live.
 */

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";

const HEDRA_API = "https://api.hedra.com/web-app/public";

export const renderRecap = action({
  args: { leaseId: v.id("leases"), script: v.string() },
  handler: async (ctx, { leaseId, script }) => {
    await ctx.runMutation(api.videos.save, { leaseId, script, status: "pending" });

    const apiKey = process.env.HEDRA_API_KEY;
    if (!apiKey) {
      return { ok: false, reason: "HEDRA_API_KEY not set — script kept for the caption player" };
    }

    try {
      const res = await fetch(`${HEDRA_API}/videos`, {
        method: "POST",
        headers: { "X-API-Key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "video",
          prompt: script,
          aspect_ratio: "16:9",
        }),
      });
      const json: any = await res.json().catch(() => ({}));
      const jobId = json?.id ?? json?.job_id ?? json?.video_id;
      if (res.ok && jobId) {
        await ctx.runMutation(api.videos.save, {
          leaseId,
          status: "processing",
          hedraJobId: String(jobId),
          script,
        });
        return { ok: true, jobId: String(jobId) };
      }
      await ctx.runMutation(api.videos.save, { leaseId, status: "error", script });
      return { ok: false, status: res.status };
    } catch (err: any) {
      await ctx.runMutation(api.videos.save, { leaseId, status: "error", script });
      return { ok: false, reason: err?.message ?? "hedra request failed" };
    }
  },
});

/** Poll a Hedra job and mark the video ready when the URL shows up. */
export const checkVideo = action({
  args: { leaseId: v.id("leases"), jobId: v.string() },
  handler: async (ctx, { leaseId, jobId }) => {
    const apiKey = process.env.HEDRA_API_KEY;
    if (!apiKey) return { ok: false };
    try {
      const res = await fetch(`${HEDRA_API}/videos/${jobId}`, {
        headers: { "X-API-Key": apiKey },
      });
      const json: any = await res.json().catch(() => ({}));
      const url: string | undefined =
        json?.url ?? json?.video_url ?? json?.result?.url ?? json?.asset?.url;
      const done = json?.status === "completed" || json?.status === "ready" || Boolean(url);
      if (done && url) {
        await ctx.runMutation(api.videos.save, { leaseId, status: "ready", url });
        return { ok: true, url };
      }
      return { ok: true, status: json?.status ?? "processing" };
    } catch (err: any) {
      return { ok: false, reason: err?.message };
    }
  },
});
