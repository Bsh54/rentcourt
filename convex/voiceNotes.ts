import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/** AssemblyAI voice notes attached to a lease. */
export const save = mutation({
  args: {
    leaseId: v.id("leases"),
    storageId: v.optional(v.id("_storage")),
    audioUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("voiceNotes", {
      leaseId: args.leaseId,
      storageId: args.storageId,
      audioUrl: args.audioUrl,
      status: "pending",
      createdAt: Date.now(),
    });
  },
});

export const patch = mutation({
  args: {
    noteId: v.id("voiceNotes"),
    status: v.union(v.literal("pending"), v.literal("ready"), v.literal("error")),
    transcript: v.optional(v.string()),
    audioUrl: v.optional(v.string()),
    error: v.optional(v.string()),
  },
  handler: async (ctx, { noteId, ...patch }) => {
    await ctx.db.patch(noteId, patch);
  },
});

export const listByLease = query({
  args: { leaseId: v.id("leases") },
  handler: async (ctx, { leaseId }) => {
    const rows = await ctx.db
      .query("voiceNotes")
      .withIndex("by_lease", (q) => q.eq("leaseId", leaseId))
      .collect();
    return rows.sort((a, b) => a.createdAt - b.createdAt);
  },
});
