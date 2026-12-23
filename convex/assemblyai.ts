"use node";

/**
 * RentCourt — AssemblyAI.
 *
 * A voice note from the tenant ("my landlord kept my deposit, what do I do?")
 * is uploaded to Convex storage, transcribed with AssemblyAI, and stored as a
 * voiceNotes row so the Report can show the transcript live.
 */

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";
import { AssemblyAI } from "assemblyai";

export const transcribeVoiceNote = action({
  args: {
    leaseId: v.id("leases"),
    storageId: v.id("_storage"),
  },
  handler: async (ctx, { leaseId, storageId }): Promise<any> => {
    const audioUrl = await ctx.storage.getUrl(storageId);
    const noteId: any = await ctx.runMutation(api.voiceNotes.save, {
      leaseId,
      storageId,
      audioUrl: audioUrl ?? undefined,
    });

    if (!audioUrl) {
      await ctx.runMutation(api.voiceNotes.patch, {
        noteId,
        status: "error",
        error: "Could not resolve the audio file URL",
      });
      return { ok: false, noteId, reason: "audio url missing" };
    }

    const apiKey = process.env.ASSEMBLYAI_API_KEY;
    if (!apiKey) {
      const reason = "ASSEMBLYAI_API_KEY not set, audio saved and transcript pending";
      await ctx.runMutation(api.voiceNotes.patch, {
        noteId,
        status: "error",
        error: reason,
      });
      return { ok: false, noteId, reason };
    }

    try {
      const client = new AssemblyAI({ apiKey });
      const transcript = await client.transcripts.transcribe({ audio: audioUrl });
      const text = transcript.text ?? "";

      await ctx.runMutation(api.voiceNotes.patch, {
        noteId,
        status: "ready",
        transcript: text,
        audioUrl,
      });

      if (text) {
        await ctx.runMutation(api.events.log, {
          leaseId,
          step: "voice_note",
          detail: text.slice(0, 4000),
        });
      }
      return { ok: true, noteId, text, status: transcript.status };
    } catch (err: any) {
      const error = err?.message ?? "assemblyai request failed";
      await ctx.runMutation(api.voiceNotes.patch, {
        noteId,
        status: "error",
        error,
      });
      return { ok: false, noteId, reason: error };
    }
  },
});
