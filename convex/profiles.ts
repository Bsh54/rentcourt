import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const upsert = mutation({
  args: {
    userId: v.optional(v.id("users")),
    building: v.optional(v.string()),
    landlord: v.optional(v.string()),
    supermemoryId: v.optional(v.string()),
    leaseCount: v.optional(v.number()),
    lastLeaseId: v.optional(v.id("leases")),
  },
  handler: async (ctx, args) => {
    const existing = args.userId
      ? await ctx.db
          .query("profiles")
          .withIndex("by_user", (q) => q.eq("userId", args.userId!))
          .first()
      : null;
    if (existing) {
      await ctx.db.patch(existing._id, {
        building: args.building ?? existing.building,
        landlord: args.landlord ?? existing.landlord,
        supermemoryId: args.supermemoryId ?? existing.supermemoryId,
        leaseCount: args.leaseCount ?? existing.leaseCount,
        lastLeaseId: args.lastLeaseId ?? existing.lastLeaseId,
        lastSeen: Date.now(),
      });
      return existing._id;
    }
    return await ctx.db.insert("profiles", {
      userId: args.userId,
      building: args.building,
      landlord: args.landlord,
      supermemoryId: args.supermemoryId,
      leaseCount: args.leaseCount,
      lastLeaseId: args.lastLeaseId,
      lastSeen: Date.now(),
    });
  },
});

export const getByUser = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    return await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
  },
});

export const latest = query({
  args: {},
  handler: async (ctx) => {
    const list = await ctx.db.query("profiles").order("desc").take(1);
    return list[0] ?? null;
  },
});
