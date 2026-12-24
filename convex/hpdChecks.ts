import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/** Anchor Browser HPD violation record — stored per lease for the Report. */
export const save = mutation({
  args: {
    leaseId: v.id("leases"),
    status: v.union(
      v.literal("pending"),
      v.literal("ok"),
      v.literal("not_configured"),
      v.literal("error"),
    ),
    summary: v.optional(v.string()),
    raw: v.optional(v.string()),
    error: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const existing = await ctx.db
      .query("hpdChecks")
      .withIndex("by_lease", (q) => q.eq("leaseId", args.leaseId))
      .first();

    const data = {
      provider: "anchor-browser",
      status: args.status,
      summary: args.summary,
      raw: args.raw?.slice(0, 6000),
      error: args.error,
      updatedAt: now,
    };

    if (existing) {
      await ctx.db.patch(existing._id, data);
      return existing._id;
    }
    return await ctx.db.insert("hpdChecks", {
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
      .query("hpdChecks")
      .withIndex("by_lease", (q) => q.eq("leaseId", leaseId))
      .first();
  },
});
