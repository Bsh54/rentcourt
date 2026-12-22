import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/** Pipeline event log — powers the live "what is happening" feed. */
export const log = mutation({
  args: {
    leaseId: v.id("leases"),
    step: v.string(),
    detail: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("events", {
      leaseId: args.leaseId,
      step: args.step,
      detail: args.detail,
      createdAt: Date.now(),
    });
  },
});

export const listByLease = query({
  args: { leaseId: v.id("leases") },
  handler: async (ctx, { leaseId }) => {
    const rows = await ctx.db
      .query("events")
      .withIndex("by_lease", (q) => q.eq("leaseId", leaseId))
      .collect();
    return rows.sort((a, b) => a.createdAt - b.createdAt);
  },
});
