import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { SAMPLE_LEASE_TEXT } from "./judge";

const statusValidator = v.union(
  v.literal("uploaded"),
  v.literal("extracting"),
  v.literal("clauses"),
  v.literal("comparing"),
  v.literal("letter"),
  v.literal("done"),
  v.literal("error"),
);

/** Step 1 of an upload: get a short-lived URL to PUT the PDF to. */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

/** Step 2: create the lease row (status "uploaded"). */
export const create = mutation({
  args: {
    filename: v.string(),
    city: v.optional(v.string()),
    userId: v.optional(v.id("users")),
    isSample: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    return await ctx.db.insert("leases", {
      filename: args.filename,
      city: args.city ?? "new-york",
      status: "uploaded",
      statusMessage: "Waiting to be read",
      userId: args.userId,
      isSample: args.isSample ?? false,
      createdAt: now,
      updatedAt: now,
    });
  },
});

/** Step 3: attach the stored PDF and kick off the analysis action. */
export const attachFile = mutation({
  args: {
    leaseId: v.id("leases"),
    fileId: v.id("_storage"),
  },
  handler: async (ctx, { leaseId, fileId }) => {
    await ctx.db.patch(leaseId, {
      fileId,
      status: "extracting",
      statusMessage: "Reading your lease",
      updatedAt: Date.now(),
    });
    await ctx.scheduler.runAfter(0, internal.analyze.analyzeLease, { leaseId });
    return leaseId;
  },
});

/**
 * Demo shortcut: seed the built-in NYC sample lease (Maple Apartments / Sara Doe)
 * and run the full pipeline on it — no upload needed.
 */
export const startSample = mutation({
  args: { userId: v.optional(v.id("users")) },
  handler: async (ctx, args) => {
    const now = Date.now();
    const leaseId = await ctx.db.insert("leases", {
      filename: "nyc-sample-lease.pdf",
      city: "new-york",
      status: "extracting",
      statusMessage: "Reading your lease",
      rawText: SAMPLE_LEASE_TEXT,
      pageCount: 8,
      isSample: true,
      userId: args.userId,
      createdAt: now,
      updatedAt: now,
    });
    await ctx.scheduler.runAfter(0, internal.analyze.analyzeLease, { leaseId });
    return leaseId;
  },
});

/** Re-run the pipeline on an existing lease (retry). */
export const retry = mutation({
  args: { leaseId: v.id("leases") },
  handler: async (ctx, { leaseId }) => {
    await ctx.db.patch(leaseId, {
      status: "extracting",
      statusMessage: "Reading your lease",
      error: undefined,
      updatedAt: Date.now(),
    });
    await ctx.scheduler.runAfter(0, internal.analyze.analyzeLease, { leaseId });
    return leaseId;
  },
});

/** Full status update (internal — called by the analyze action). */
export const patchStatus = mutation({
  args: {
    leaseId: v.id("leases"),
    status: statusValidator,
    statusMessage: v.optional(v.string()),
    rawText: v.optional(v.string()),
    pageCount: v.optional(v.number()),
    clausesChecked: v.optional(v.number()),
    totalRecoverableCents: v.optional(v.number()),
    tenantName: v.optional(v.string()),
    landlordName: v.optional(v.string()),
    buildingName: v.optional(v.string()),
    monthlyRentCents: v.optional(v.number()),
    error: v.optional(v.string()),
  },
  handler: async (ctx, { leaseId, ...patch }) => {
    await ctx.db.patch(leaseId, { ...patch, updatedAt: Date.now() });
  },
});

export const get = query({
  args: { leaseId: v.id("leases") },
  handler: async (ctx, { leaseId }) => await ctx.db.get(leaseId),
});

export const getByFile = query({
  args: { fileId: v.id("_storage") },
  handler: async (ctx, { fileId }) => {
    return await ctx.db
      .query("leases")
      .filter((q) => q.eq(q.field("fileId"), fileId))
      .first();
  },
});

export const latest = query({
  args: {},
  handler: async (ctx) => {
    const list = await ctx.db.query("leases").order("desc").take(1);
    return list[0] ?? null;
  },
});

export const listByUser = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    return await ctx.db
      .query("leases")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(20);
  },
});
