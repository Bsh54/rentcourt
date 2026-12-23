import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";

/**
 * WorkOS identities mapped to RentCourt tenants.
 * `tokenIdentifier` = WorkOS user id (e.g. "user_01H...").
 */
export const upsertFromWorkos = internalMutation({
  args: {
    workosUserId: v.string(),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
  },
  handler: async (ctx, { workosUserId, email, name }) => {
    const existing = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", workosUserId))
      .first();
    if (existing) {
      await ctx.db.patch(existing._id, {
        email: email ?? existing.email,
        name: name ?? existing.name,
        workosUserId,
      });
      return existing._id;
    }
    return await ctx.db.insert("users", {
      tokenIdentifier: workosUserId,
      workosUserId,
      email,
      name,
      createdAt: Date.now(),
    });
  },
});

export const get = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => await ctx.db.get(userId),
});
