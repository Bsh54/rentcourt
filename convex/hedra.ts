"use node";

/**
 * RentCourt — Hedra avatar recap video (Hedra v3 API).
 *
 * Flow (all on https://api.hedra.com/v3, header `X-API-Key`):
 *   1. narration   — RodiumAI /v1/audio/speech renders the ~30s voiceover
 *                    (a silent WAV of the same length if TTS is unavailable)
 *   2. POST /files — upload the avatar still + the audio, get two handles
 *   3. POST /models/hedra-avatar — submit the talking-avatar job
 *   4. GET /jobs/{id} — poll until COMPLETED, then save outputs[0].url
 *
 * Hedra v3 is asynchronous: submit returns a job id (202) and the video URL
 * appears in the job's `outputs[]` when the job completes. This action polls
 * itself with the Convex scheduler until the video is ready.
 */

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";

const HEDRA_API = "https://api.hedra.com/v3";
const AVATAR_MODEL = process.env.HEDRA_AVATAR_MODEL || "hedra-avatar";
const AVATAR_IMAGE_URL =
  process.env.RENTCOURT_AVATAR_URL || "https://rentcourt.pages.dev/agent-avatar.png";
const POLL_INTERVAL_MS = 15_000;
const MAX_POLLS = 24;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** 8-bit mono PCM silence — used when the TTS gateway is down. */
function silentWav(seconds: number): Uint8Array {
  const sampleRate = 16000;
  const n = Math.max(1, Math.round(seconds * sampleRate));
  const buf = Buffer.alloc(44 + n);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate, 28);
  buf.writeUInt16LE(1, 32);
  buf.writeUInt16LE(8, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n, 40);
  buf.fill(128, 44);
  return new Uint8Array(buf);
}

/** Narration audio: RodiumAI TTS when reachable, otherwise a silent track. */
async function makeNarration(script: string): Promise<{
  bytes: Uint8Array;
  contentType: string;
  filename: string;
  source: string;
}> {
  const key = process.env.RODIUM_API_KEY;
  if (key) {
    try {
      const base = (
        process.env.RODIUM_BASE_URL || "https://api.rodiumai.io/v1"
      ).replace(/\/$/, "");
      const model = process.env.TTS_MODEL || "openai/gpt-4o-mini-tts";
      const res = await fetch(`${base}/audio/speech`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          input: script,
          voice: process.env.TTS_VOICE || "nova",
          response_format: "mp3",
        }),
      });
      if (res.ok) {
        const ab = await res.arrayBuffer();
        if (ab.byteLength > 1000) {
          return {
            bytes: new Uint8Array(ab),
            contentType: "audio/mpeg",
            filename: "rentcourt-recap.mp3",
            source: `rodium:${model}`,
          };
        }
      }
    } catch {
      /* fall through to silent track */
    }
  }
  const words = script.trim().split(/\s+/).filter(Boolean).length;
  const seconds = Math.min(60, Math.max(8, Math.ceil(words / 2.6)));
  return {
    bytes: silentWav(seconds),
    contentType: "audio/wav",
    filename: "rentcourt-recap.wav",
    source: "silent-fallback",
  };
}

/** POST /v3/files — returns the short-lived handle URL to pass as a media input. */
async function uploadToHedra(
  apiKey: string,
  bytes: Uint8Array,
  filename: string,
  contentType: string,
): Promise<string> {
  let last: any = null;
  for (let i = 0; i < 3; i++) {
    try {
      const form = new FormData();
      form.append(
        "file",
        new Blob([bytes as any], { type: contentType }),
        filename,
      );
      const res = await fetch(`${HEDRA_API}/files`, {
        method: "POST",
        headers: { "X-API-Key": apiKey },
        body: form,
      });
      const json: any = await res.json().catch(() => ({}));
      if (res.ok && json?.url) return String(json.url);
      last = { status: res.status, json };
    } catch (err) {
      last = String(err);
    }
    await sleep(800);
  }
  throw new Error("Hedra upload failed: " + JSON.stringify(last).slice(0, 300));
}

export const renderRecap = action({
  args: { leaseId: v.id("leases"), script: v.string() },
  handler: async (ctx, { leaseId, script }) => {
    await ctx.runMutation(api.videos.save, { leaseId, script, status: "pending" });

    const apiKey = process.env.HEDRA_API_KEY;
    if (!apiKey) {
      return { ok: false, reason: "HEDRA_API_KEY not set — script kept for the caption player" };
    }

    try {
      /* 1. avatar still + narration → Hedra file handles */
      const imageRes = await fetch(AVATAR_IMAGE_URL);
      if (!imageRes.ok) {
        throw new Error(`avatar image ${imageRes.status} (${AVATAR_IMAGE_URL})`);
      }
      const imageBytes = new Uint8Array(await imageRes.arrayBuffer());
      const imageHandle = await uploadToHedra(
        apiKey,
        imageBytes,
        "rentcourt-agent.png",
        "image/png",
      );

      const narration = await makeNarration(script);
      const audioHandle = await uploadToHedra(
        apiKey,
        narration.bytes,
        narration.filename,
        narration.contentType,
      );

      /* 2. submit the hedra-avatar job (v3: POST /models/{id} with { input }) */
      const res = await fetch(`${HEDRA_API}/models/${AVATAR_MODEL}`, {
        method: "POST",
        headers: { "X-API-Key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          input: {
            aspect_ratio: "16:9",
            resolution: process.env.HEDRA_RESOLUTION || "540p",
            prompt: script,
            start_image: { source: "url", url: imageHandle },
            audio: { source: "url", url: audioHandle },
          },
        }),
      });
      const json: any = await res.json().catch(() => ({}));
      const jobId = json?.job_id ?? json?.id;

      if (res.ok && jobId) {
        await ctx.runMutation(api.videos.save, {
          leaseId,
          status: "processing",
          hedraJobId: String(jobId),
          script,
        });
        await ctx.scheduler.runAfter(POLL_INTERVAL_MS, api.hedra.checkVideo, {
          leaseId,
          jobId: String(jobId),
          attempt: 1,
        });
        await ctx.runMutation(api.events.log, {
          leaseId,
          step: "hedra",
          detail: `Hedra avatar job ${String(jobId)} submitted (${narration.source})`,
        });
        return { ok: true, jobId: String(jobId), audio: narration.source };
      }

      await ctx.runMutation(api.videos.save, { leaseId, status: "error", script });
      await ctx.runMutation(api.events.log, {
        leaseId,
        step: "hedra",
        detail: `Hedra submit failed (${res.status}): ${JSON.stringify(json).slice(0, 300)}`,
      });
      return { ok: false, status: res.status, error: json };
    } catch (err: any) {
      await ctx.runMutation(api.videos.save, { leaseId, status: "error", script });
      await ctx.runMutation(api.events.log, {
        leaseId,
        step: "hedra",
        detail: `Hedra error: ${String(err?.message ?? err).slice(0, 300)}`,
      });
      return { ok: false, reason: String(err?.message ?? err) };
    }
  },
});

/** Poll a Hedra job and mark the video ready when `outputs[].url` shows up. */
export const checkVideo = action({
  args: {
    leaseId: v.id("leases"),
    jobId: v.string(),
    attempt: v.optional(v.number()),
  },
  handler: async (ctx, { leaseId, jobId, attempt }) => {
    const apiKey = process.env.HEDRA_API_KEY;
    if (!apiKey) return { ok: false };
    const n = attempt ?? 0;

    try {
      const res = await fetch(`${HEDRA_API}/jobs/${jobId}`, {
        headers: { "X-API-Key": apiKey },
      });
      const json: any = await res.json().catch(() => ({}));
      const status = String(json?.status ?? "");
      const outputs: any[] = Array.isArray(json?.outputs) ? json.outputs : [];
      const url =
        outputs.find((o) => o?.url)?.url ??
        json?.outputs?.[0]?.url ??
        json?.url ??
        json?.result?.url;

      if ((status === "COMPLETED" || url) && url) {
        await ctx.runMutation(api.videos.save, {
          leaseId,
          status: "ready",
          url: String(url),
          hedraJobId: jobId,
        });
        await ctx.runMutation(api.events.log, {
          leaseId,
          step: "hedra",
          detail: "Avatar recap video ready",
        });
        return { ok: true, url };
      }

      if (status === "FAILED") {
        await ctx.runMutation(api.videos.save, {
          leaseId,
          status: "error",
          hedraJobId: jobId,
        });
        await ctx.runMutation(api.events.log, {
          leaseId,
          step: "hedra",
          detail: `Hedra job failed: ${JSON.stringify(json?.error ?? {}).slice(0, 300)}`,
        });
        return { ok: true, status: "FAILED", error: json?.error };
      }

      if (n < MAX_POLLS) {
        await ctx.scheduler.runAfter(POLL_INTERVAL_MS, api.hedra.checkVideo, {
          leaseId,
          jobId,
          attempt: n + 1,
        });
      }
      return { ok: true, status: status || "processing", progress: json?.progress ?? null };
    } catch (err: any) {
      if (n < MAX_POLLS) {
        await ctx.scheduler.runAfter(POLL_INTERVAL_MS, api.hedra.checkVideo, {
          leaseId,
          jobId,
          attempt: n + 1,
        });
      }
      return { ok: false, reason: String(err?.message ?? err) };
    }
  },
});
