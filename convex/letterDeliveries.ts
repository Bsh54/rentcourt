import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/** Composio Gmail delivery — stored per lease so the Report can show it. */
export const save = mutation({
  args: {
    leaseId: v.id("leases"),
    status: v.union(
      v.literal("pending"),
      v.literal("not_configured"),
      v.literal("connect_required"),
      v.literal("drafted"),
      v.literal("error"),
    ),
    draftId: v.optional(v.string()),
    draftUrl: v.optional(v.string()),
    recipient: v.optional(v.string()),
    connectUrl: v.optional(v.string()),
    message: v.optional(v.string()),
    error: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const existing = await ctx.db
      .query("letterDeliveries")
      .withIndex("by_lease", (q) => q.eq("leaseId", args.leaseId))
      .first();

    const data = {
      provider: "composio-gmail",
      status: args.status,
      draftId: args.draftId,
      draftUrl: args.draftUrl,
      recipient: args.recipient,
      connectUrl: args.connectUrl,
      message: args.message,
      error: args.error,
      updatedAt: now,
    };

    if (existing) {
      await ctx.db.patch(existing._id, data);
      return existing._id;
    }
    return await ctx.db.insert("letterDeliveries", {
      leaseId: args.leaseId,
      createdAt: now,
      ...data,
    });
  },
});

export const getByLease = query({
  args: { leaseId: v.id("leases") },
  handler: async (ctx, { leaseId }) => {
    return await ctx.db
      .query("letterDeliveries")
      .withIndex("by_lease", (q) => q.eq("leaseId", leaseId))
      .first();
  },
});
