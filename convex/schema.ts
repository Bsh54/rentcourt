import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * RentCourt — Convex schema.
 *
 * Every table is indexed for the realtime report flow:
 * lease → clauses → findings → letter → video.
 */
export default defineSchema({
  users: defineTable({
    tokenIdentifier: v.string(),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    workosUserId: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_token", ["tokenIdentifier"]),

  leases: defineTable({
    userId: v.optional(v.id("users")),
    fileId: v.optional(v.id("_storage")),
    filename: v.string(),
    city: v.string(),
    status: v.union(
      v.literal("uploaded"),
      v.literal("extracting"),
      v.literal("clauses"),
      v.literal("comparing"),
      v.literal("letter"),
      v.literal("done"),
      v.literal("error"),
    ),
    statusMessage: v.optional(v.string()),
    rawText: v.optional(v.string()),
    pageCount: v.optional(v.number()),
    clausesChecked: v.optional(v.number()),
    totalRecoverableCents: v.optional(v.number()),
    tenantName: v.optional(v.string()),
    landlordName: v.optional(v.string()),
    buildingName: v.optional(v.string()),
    monthlyRentCents: v.optional(v.number()),
    isSample: v.optional(v.boolean()),
    error: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"]),

  clauses: defineTable({
    leaseId: v.id("leases"),
    idx: v.number(),
    page: v.number(),
    text: v.string(),
    category: v.string(),
  }).index("by_lease", ["leaseId"]),

  rules: defineTable({
    city: v.string(),
    key: v.string(),
    category: v.string(),
    title: v.string(),
    requirement: v.string(),
    citation: v.string(),
    sourceUrl: v.string(),
    limitText: v.string(),
    active: v.boolean(),
    rawMarkdown: v.optional(v.string()),
    fetchedAt: v.optional(v.number()),
  })
    .index("by_city_active", ["city", "active"])
    .index("by_key", ["key"]),

  findings: defineTable({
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
    createdAt: v.number(),
  }).index("by_lease", ["leaseId"]),

  letters: defineTable({
    leaseId: v.id("leases"),
    subject: v.string(),
    body: v.string(),
    createdAt: v.number(),
  }).index("by_lease", ["leaseId"]),

  profiles: defineTable({
    userId: v.optional(v.id("users")),
    building: v.optional(v.string()),
    landlord: v.optional(v.string()),
    supermemoryId: v.optional(v.string()),
    lastSeen: v.number(),
    leaseCount: v.optional(v.number()),
    lastLeaseId: v.optional(v.id("leases")),
  }).index("by_user", ["userId"]),

  videos: defineTable({
    leaseId: v.id("leases"),
    status: v.union(
      v.literal("pending"),
      v.literal("processing"),
      v.literal("ready"),
      v.literal("error"),
    ),
    hedraJobId: v.optional(v.string()),
    url: v.optional(v.string()),
    script: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_lease", ["leaseId"]),

  events: defineTable({
    leaseId: v.id("leases"),
    step: v.string(),
    detail: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_lease", ["leaseId"]),

  /** Treg landlord footprint lookup — persisted so the report can show it. */
  landlordChecks: defineTable({
    leaseId: v.id("leases"),
    provider: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("ok"),
      v.literal("not_configured"),
      v.literal("error"),
    ),
    summary: v.optional(v.string()),
    raw: v.optional(v.string()),
    error: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_lease", ["leaseId"]),

  /** Supermemory tenant memory — one row per analysed lease. */
  memories: defineTable({
    leaseId: v.id("leases"),
    status: v.union(v.literal("saved"), v.literal("local")),
    summary: v.string(),
    building: v.optional(v.string()),
    landlord: v.optional(v.string()),
    violationCount: v.optional(v.number()),
    totalRecoverableCents: v.optional(v.number()),
    supermemoryId: v.optional(v.string()),
    priorCount: v.optional(v.number()),
    createdAt: v.number(),
  }).index("by_lease", ["leaseId"]),

  /**
   * Anchor Browser — the landlord's NYC HPD violation record, pulled by an AI
   * browser agent that actually visits the public HPD portal. One row per lease,
   * shown next to the Treg web footprint on the Report's landlord card.
   */
  hpdChecks: defineTable({
    leaseId: v.id("leases"),
    provider: v.string(), // "anchor-browser"
    status: v.union(
      v.literal("pending"),
      v.literal("ok"),
      v.literal("not_configured"),
      v.literal("error"),
    ),
    summary: v.optional(v.string()),
    raw: v.optional(v.string()),
    error: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_lease", ["leaseId"]),

  /**
   * Composio Gmail delivery — one row per lease. The demand letter is prepared
   * as a DRAFT in the tenant's own Gmail (Mode A: the tenant reviews and sends
   * it themselves, so a legal demand never leaves without a human in the loop).
   */
  letterDeliveries: defineTable({
    leaseId: v.id("leases"),
    provider: v.string(), // "composio-gmail"
    status: v.union(
      v.literal("pending"),
      v.literal("not_configured"),
      v.literal("connect_required"),
      v.literal("drafted"),
      v.literal("error"),
    ),
    draftId: v.optional(v.string()),
    draftUrl: v.optional(v.string()),
    recipient: v.optional(v.string()),
    connectUrl: v.optional(v.string()),
    message: v.optional(v.string()),
    error: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_lease", ["leaseId"]),

  /** AssemblyAI voice notes a tenant records on a lease. */
  voiceNotes: defineTable({
    leaseId: v.id("leases"),
    storageId: v.optional(v.id("_storage")),
    audioUrl: v.optional(v.string()),
    status: v.union(v.literal("pending"), v.literal("ready"), v.literal("error")),
    transcript: v.optional(v.string()),
    error: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_lease", ["leaseId"]),
});
