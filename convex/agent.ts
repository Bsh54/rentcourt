import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { api } from "./_generated/api";
import { photon } from "./photon";

/**
 * Photon (iMessage) turn handler.
 * The tenant texts the RentCourt number → we read the latest lease + findings
 * from Convex and reply in-thread with the verdict.
 */
export const respond = internalAction({
  args: {
    spaceId: v.string(),
    turnId: v.string(),
    messages: v.array(v.any()),
    carried: v.array(v.any()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await photon.markMessageRead(ctx, args);

    let reply =
      "RentCourt here. Send me your lease ID and I will text you what it found.";

    try {
      const latest = await ctx.runQuery(api.leases.latest, {});
      if (latest) {
        const findings = await ctx.runQuery(api.findings.listByLease, {
          leaseId: latest._id,
        });
        const total = Math.round((latest.totalRecoverableCents ?? 0) / 100);
        reply =
          latest.status === "done"
            ? `RentCourt: ${findings.length} violations in ${latest.filename}, about $${total.toLocaleString("en-US")} recoverable. I have your demand letter ready — reply LETTER to get it.`
            : `RentCourt is still reading ${latest.filename} (${latest.statusMessage ?? latest.status}). I will text you when the report is ready.`;
      }
    } catch {
      /* keep the default reply */
    }

    if (await photon.isCancelled(ctx, args)) return null;

    await photon.sendMessage(ctx, {
      spaceId: args.spaceId,
      turnId: args.turnId,
      content: { type: "text", format: "plain", text: reply },
    });
    await photon.completeTurn(ctx, args);
    return null;
  },
});
