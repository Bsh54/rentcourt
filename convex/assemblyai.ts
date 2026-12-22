"use node";

/**
 * RentCourt — AssemblyAI.
 *
 * A voice note from the tenant ("my landlord kept my deposit, what do I do?")
 * is transcribed with AssemblyAI and appended to the lease's event feed, so the
 * case file listens as well as reads.
 */

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";
import { AssemblyAI } from "assemblyai";

export const transcribeVoiceNote = action({
  args: {
    leaseId: v.id("leases"),
    audioUrl: v.string(),
  },
  handler: async (ctx, { leaseId, audioUrl }) => {
    const apiKey = process.env.ASSEMBLYAI_API_KEY;
    if (!apiKey) return { ok: false, reason: "ASSEMBLYAI_API_KEY not set" };

    try {
      const client = new AssemblyAI({ apiKey });
      const transcript = await client.transcripts.transcribe({ audio: audioUrl });
      const text = transcript.text ?? "";
      if (text) {
        await ctx.runMutation(api.events.log, {
          leaseId,
          step: "voice_note",
          detail: text.slice(0, 4000),
        });
      }
      return { ok: true, text, status: transcript.status };
    } catch (err: any) {
      return { ok: false, reason: err?.message ?? "assemblyai request failed" };
    }
  },
});
