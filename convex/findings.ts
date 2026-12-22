import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const findingFields = {
  leaseId: v.id("leases"),
  clauseId: v.optional(v.id("clauses")),
  clauseNumber: v.number(),
  page: v.number(),
  ruleKey: v.string(),
  verdict: v.union(v.literal("violation"), v.literal("unclear"), v.literal("ok")),
  severity: v.union(v.literal("high"), v.literal("medium"), v.literal("low")),
  title: v.string(),
  explanation: v.string(),
  evidenceQuote: v.string(),
  citation: v.string(),
  sourceUrl: v.string(),
  sourceLabel: v.string(),
  estimatedValueCents: v.number(),
  engine: v.optional(v.string()),
};

/** One finding at a time — the UI highlights each row as it lands. */
export const addOne = mutation({
  args: findingFields,
  handler: async (ctx, args) => {
    return await ctx.db.insert("findings", { ...args, createdAt: Date.now() });
  },
});

export const addMany = mutation({
  args: {
    findings: v.array(v.object(findingFields)),
  },
  handler: async (ctx, { findings }) => {
    const ids = [];
    for (const f of findings) {
      ids.push(await ctx.db.insert("findings", { ...f, createdAt: Date.now() }));
    }
    return ids;
  },
});

export const listByLease = query({
  args: { leaseId: v.id("leases") },
  handler: async (ctx, { leaseId }) => {
    const rows = await ctx.db
      .query("findings")
      .withIndex("by_lease", (q) => q.eq("leaseId", leaseId))
      .collect();
    return rows.sort((a, b) => a.clauseNumber - b.clauseNumber);
  },
});

export const clearForLease = mutation({
  args: { leaseId: v.id("leases") },
  handler: async (ctx, { leaseId }) => {
    const rows = await ctx.db
      .query("findings")
      .withIndex("by_lease", (q) => q.eq("leaseId", leaseId))
      .collect();
    for (const row of rows) await ctx.db.delete(row._id);
    return rows.length;
  },
});
