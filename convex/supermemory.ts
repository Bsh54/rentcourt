"use node";

/**
 * RentCourt — Supermemory profile.
 *
 * Every analysed lease is written to the tenant's Supermemory container
 * (containerTag = userId or "demo"). A `memories` row is always stored in
 * Convex so the Report can show "we remember you" even without an API key;
 * the Supermemory id is attached once the document is saved.
 */

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";
import { Supermemory } from "supermemory";

const SUPERMEMORY_HOST = "https://api.supermemory.ai";

export const saveLeaseMemory = action({
  args: { leaseId: v.id("leases") },
  handler: async (ctx, { leaseId }): Promise<any> => {
    const lease: any = await ctx.runQuery(api.leases.get, { leaseId });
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

    // How many earlier reviews of this same landlord do we already remember?
    const recent: any[] = await ctx.runQuery(api.memories.listRecent, { limit: 25 });
    const priorCount: number = recent.filter(
      (m) =>
        m.leaseId !== leaseId &&
        lease.landlordName &&
        m.landlord === lease.landlordName,
    ).length;

    const summary = [
      lease.buildingName ?? lease.filename,
      `${findings.length} violations`,
      `$${Math.round((lease.totalRecoverableCents ?? 0) / 100).toLocaleString("en-US")} recoverable`,
      `landlord ${lease.landlordName ?? "unknown"}`,
    ].join(" · ");

    const apiKey = process.env.SUPERMEMORY_API_KEY;
    let memoryId: string | undefined;

    if (apiKey) {
      try {
        // Supermemory SDK first (it handles retries/signing), HTTP fallback below.
        const client: any = new (Supermemory as any)({ apiKey });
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
      } catch {
        /* memory row still saved in Convex */
      }
    }

    // Persist the visible memory row in Convex either way.
    await ctx.runMutation(api.memories.save, {
      leaseId,
      status: memoryId ? "saved" : "local",
      summary,
      building: lease.buildingName,
      landlord: lease.landlordName,
      violationCount: findings.length,
      totalRecoverableCents: lease.totalRecoverableCents ?? 0,
      supermemoryId: memoryId,
      priorCount,
    });

    await ctx.runMutation(api.profiles.upsert, {
      userId: lease.userId,
      building: lease.buildingName,
      landlord: lease.landlordName,
      supermemoryId: memoryId ? String(memoryId) : undefined,
      leaseCount: 1,
      lastLeaseId: leaseId,
    });

    return { ok: Boolean(memoryId), memoryId: memoryId ?? null, priorCount };
  },
});
