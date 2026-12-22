"use node";

/**
 * RentCourt — Supermemory profile.
 *
 * Every analysed lease is written to the tenant's Supermemory container
 * (containerTag = userId or "demo"). Next time a lease shows up, RentCourt
 * already knows the building, the landlord and the last findings.
 */

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";
import { Supermemory } from "supermemory";

const SUPERMEMORY_HOST = "https://api.supermemory.ai";

export const saveLeaseMemory = action({
  args: { leaseId: v.id("leases") },
  handler: async (ctx, { leaseId }) => {
    const lease = await ctx.runQuery(api.leases.get, { leaseId });
    if (!lease) return { ok: false, reason: "lease not found" };

    const findings = await ctx.runQuery(api.findings.listByLease, { leaseId });
    const containerTag = lease.userId ?? "demo";
    const content = [
      `RentCourt lease review — ${lease.buildingName ?? lease.filename}`,
      `Landlord: ${lease.landlordName ?? "unknown"}`,
      `Tenant: ${lease.tenantName ?? "unknown"}`,
      `Monthly rent: $${Math.round((lease.monthlyRentCents ?? 0) / 100)}`,
      `Violations: ${findings.length}`,
      ...findings.map(
        (f: any) => `- Clause ${f.clauseNumber}: ${f.title} (${f.citation})`,
      ),
    ].join("\n");

    const apiKey = process.env.SUPERMEMORY_API_KEY;

    // Persist the profile row in Convex either way.
    await ctx.runMutation(api.profiles.upsert, {
      userId: lease.userId,
      building: lease.buildingName,
      landlord: lease.landlordName,
      leaseCount: 1,
      lastLeaseId: leaseId,
    });

    if (!apiKey) {
      return { ok: false, reason: "SUPERMEMORY_API_KEY not set — profile kept in Convex" };
    }

    try {
      // Supermemory SDK first (it handles retries/signing), HTTP fallback below.
      const client: any = new (Supermemory as any)({ apiKey });
      let memoryId: string | undefined;
      if (typeof client?.add === "function") {
        const res: any = await client.add({ content, containerTags: [containerTag] });
        memoryId = res?.id ?? res?.documentId;
      } else {
        const res = await fetch(`${SUPERMEMORY_HOST}/v3/documents`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ content, containerTags: [containerTag] }),
        });
        const json: any = await res.json().catch(() => ({}));
        memoryId = json?.id;
      }
      if (memoryId) {
        await ctx.runMutation(api.profiles.upsert, {
          userId: lease.userId,
          supermemoryId: String(memoryId),
        });
      }
      return { ok: true, memoryId: memoryId ?? null };
    } catch (err: any) {
      return { ok: false, reason: err?.message ?? "supermemory request failed" };
    }
  },
});
