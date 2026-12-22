import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const save = mutation({
  args: {
    leaseId: v.id("leases"),
    subject: v.string(),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    // one letter per lease — replace any previous one
    const existing = await ctx.db
      .query("letters")
      .withIndex("by_lease", (q) => q.eq("leaseId", args.leaseId))
      .collect();
    for (const row of existing) await ctx.db.delete(row._id);
    return await ctx.db.insert("letters", {
      leaseId: args.leaseId,
      subject: args.subject,
      body: args.body,
      createdAt: Date.now(),
    });
  },
});

export const getByLease = query({
  args: { leaseId: v.id("leases") },
  handler: async (ctx, { leaseId }) => {
    return await ctx.db
      .query("letters")
      .withIndex("by_lease", (q) => q.eq("leaseId", leaseId))
      .first();
  },
});
