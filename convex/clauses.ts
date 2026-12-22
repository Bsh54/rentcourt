import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const addMany = mutation({
  args: {
    leaseId: v.id("leases"),
    clauses: v.array(
      v.object({
        idx: v.number(),
        page: v.number(),
        text: v.string(),
        category: v.string(),
      }),
    ),
  },
  handler: async (ctx, { leaseId, clauses }) => {
    const ids = [];
    for (const c of clauses) {
      ids.push(
        await ctx.db.insert("clauses", {
          leaseId,
          idx: c.idx,
          page: c.page,
          text: c.text,
          category: c.category,
        }),
      );
    }
    return ids;
  },
});

export const listByLease = query({
  args: { leaseId: v.id("leases") },
  handler: async (ctx, { leaseId }) => {
    const clauses = await ctx.db
      .query("clauses")
      .withIndex("by_lease", (q) => q.eq("leaseId", leaseId))
      .collect();
    return clauses.sort((a, b) => a.idx - b.idx);
  },
});

export const clearForLease = mutation({
  args: { leaseId: v.id("leases") },
  handler: async (ctx, { leaseId }) => {
    const rows = await ctx.db
      .query("clauses")
      .withIndex("by_lease", (q) => q.eq("leaseId", leaseId))
      .collect();
    for (const row of rows) await ctx.db.delete(row._id);
    return rows.length;
  },
});
