import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const statusValidator = v.union(
  v.literal("pending"),
  v.literal("processing"),
  v.literal("ready"),
  v.literal("error"),
);

export const save = mutation({
  args: {
    leaseId: v.id("leases"),
    status: statusValidator,
    hedraJobId: v.optional(v.string()),
    url: v.optional(v.string()),
    script: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("videos")
      .withIndex("by_lease", (q) => q.eq("leaseId", args.leaseId))
      .first();
    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, {
        status: args.status,
        hedraJobId: args.hedraJobId ?? existing.hedraJobId,
        url: args.url ?? existing.url,
        script: args.script ?? existing.script,
        updatedAt: now,
      });
      return existing._id;
    }
    return await ctx.db.insert("videos", {
      leaseId: args.leaseId,
      status: args.status,
      hedraJobId: args.hedraJobId,
      url: args.url,
      script: args.script,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const getByLease = query({
  args: { leaseId: v.id("leases") },
  handler: async (ctx, { leaseId }) => {
    return await ctx.db
      .query("videos")
      .withIndex("by_lease", (q) => q.eq("leaseId", leaseId))
      .first();
  },
});
