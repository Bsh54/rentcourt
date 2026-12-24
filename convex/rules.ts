import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { CITY, NY_RULES } from "./rulesData";

/** Public: the rules the UI shows next to each citation. */
export const listByCity = query({
  args: { city: v.optional(v.string()) },
  handler: async (ctx, { city }) => {
    const rows = await ctx.db
      .query("rules")
      .withIndex("by_city_active", (q) => q.eq("city", city ?? CITY).eq("active", true))
      .collect();
    // fall back to the hand-written rulebook if the table was never seeded
    return rows.length ? rows : NY_RULES;
  },
});

export const getByCity = query({
  args: { city: v.optional(v.string()) },
  handler: async (ctx, { city }) => {
    return await ctx.db
      .query("rules")
      .withIndex("by_city_active", (q) => q.eq("city", city ?? CITY).eq("active", true))
      .collect();
  },
});

/** Seed (or refresh) the New York rulebook. Idempotent by rule key. */
export const seedDefaults = mutation({
  args: {},
  handler: async (ctx) => {
    let inserted = 0;
    let updated = 0;
    for (const rule of NY_RULES) {
      const existing = await ctx.db
        .query("rules")
        .withIndex("by_key", (q) => q.eq("key", rule.key))
        .first();
      if (existing) {
        await ctx.db.patch(existing._id, { ...rule });
        updated++;
      } else {
        await ctx.db.insert("rules", { ...rule });
        inserted++;
      }
    }
    return { inserted, updated };
  },
});

/** Internal: upsert one rule (used by the Firecrawl law refresh). */
export const upsert = mutation({
  args: {
    key: v.string(),
    rawMarkdown: v.optional(v.string()),
    fetchedAt: v.optional(v.number()),
    requirement: v.optional(v.string()),
    source: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("rules")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .first();
    if (!existing) return null;
    await ctx.db.patch(existing._id, {
      rawMarkdown: args.rawMarkdown,
      fetchedAt: args.fetchedAt,
      ...(args.source ? { source: args.source } : {}),
      ...(args.requirement ? { requirement: args.requirement } : {}),
    });
    return existing._id;
  },
});
