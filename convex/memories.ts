import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/** Supermemory tenant memory — one row per analysed lease, shown in the Report. */
export const save = mutation({
  args: {
    leaseId: v.id("leases"),
    status: v.union(v.literal("saved"), v.literal("local")),
    summary: v.string(),
    building: v.optional(v.string()),
    landlord: v.optional(v.string()),
    violationCount: v.optional(v.number()),
    totalRecoverableCents: v.optional(v.number()),
    supermemoryId: v.optional(v.string()),
    priorCount: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("memories")
      .withIndex("by_lease", (q) => q.eq("leaseId", args.leaseId))
      .first();
    const data = { ...args, createdAt: Date.now() };
    if (existing) {
      await ctx.db.patch(existing._id, data);
      return existing._id;
    }
    return await ctx.db.insert("memories", data);
  },
});

export const getByLease = query({
  args: { leaseId: v.id("leases") },
  handler: async (ctx, { leaseId }) => {
    return await ctx.db
      .query("memories")
      .withIndex("by_lease", (q) => q.eq("leaseId", leaseId))
      .first();
  },
});

export const listRecent = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit }) => {
    return await ctx.db
      .query("memories")
      .order("desc")
      .take(limit ?? 10);
  },
});
