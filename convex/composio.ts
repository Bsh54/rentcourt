"use node";

/**
 * RentCourt — Composio (Gmail delivery).
 *
 * A demand letter is worthless until it is sent. Composio turns the finished
 * letter into a real Gmail DRAFT inside the tenant's own mailbox (Mode A): the
 * tenant reviews it and hits send, so a legal demand never leaves without a
 * human in the loop, and it goes out from the tenant's own address, which is
 * what a demand letter to a landlord has to do.
 *
 * Flow (Composio TypeScript SDK, @composio/core):
 *   1. connectedAccounts.list(...)  — is this tenant's Gmail already linked?
 *   2. if not  → connectedAccounts.link(userId, authConfigId) → hosted OAuth URL
 *   3. if yes  → tools.execute("GMAIL_CREATE_EMAIL_DRAFT", { userId, arguments })
 *
 * Fail-soft: no COMPOSIO_API_KEY / COMPOSIO_GMAIL_AUTH_CONFIG_ID → the report
 * still shows the letter with a copy / download button (status "not_configured").
 */

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";
import { Composio } from "@composio/core";

const DRAFT_TOOL = "GMAIL_CREATE_EMAIL_DRAFT";
const GMAIL_DRAFTS_URL = "https://mail.google.com/mail/u/0/#drafts";

/** Stable Composio user id: the signed-in tenant, or a shared demo identity. */
function composioUserId(lease: any): string {
  return lease?.userId ? `rentcourt-${lease.userId}` : "rentcourt-demo";
}

/** Best-effort extraction of the draft id from the tool response. */
function extractDraftId(data: any): string | undefined {
  if (!data) return undefined;
  const d = typeof data === "string" ? safeParse(data) : data;
  return (
    d?.id ??
    d?.draft?.id ??
    d?.response_data?.id ??
    d?.response_data?.draft?.id ??
    undefined
  );
}

function safeParse(s: string): any {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

/**
 * Prepare (or refresh) the Gmail draft for a lease's demand letter.
 * Public so the Report can call it again after the tenant links Gmail.
 */
export const prepareLetterDraft = action({
  args: {
    leaseId: v.id("leases"),
    recipientEmail: v.optional(v.string()),
  },
  handler: async (ctx, { leaseId, recipientEmail }): Promise<any> => {
    const lease: any = await ctx.runQuery(api.leases.get, { leaseId });
    if (!lease) return { ok: false, reason: "lease not found" };

    const letter: any = await ctx.runQuery(api.letters.getByLease, { leaseId });
    if (!letter) {
      await ctx.runMutation(api.letterDeliveries.save, {
        leaseId,
        status: "pending",
        message: "Waiting for the demand letter to be written.",
      });
      return { ok: false, reason: "letter not ready" };
    }

    const apiKey = process.env.COMPOSIO_API_KEY;
    const authConfigId = process.env.COMPOSIO_GMAIL_AUTH_CONFIG_ID;
    if (!apiKey || !authConfigId) {
      await ctx.runMutation(api.letterDeliveries.save, {
        leaseId,
        status: "not_configured",
        recipient: recipientEmail,
        message:
          "Connect Gmail (Composio) to drop this letter straight into your drafts. Until then, copy or download it below.",
      });
      return { ok: false, reason: "COMPOSIO_API_KEY / COMPOSIO_GMAIL_AUTH_CONFIG_ID not set" };
    }

    const userId = composioUserId(lease);

    try {
      const composio = new Composio({ apiKey });

      /* 1. is this tenant's Gmail already connected? */
      const connections = await composio.connectedAccounts.list({
        userIds: [userId],
        authConfigIds: [authConfigId],
        statuses: ["ACTIVE"],
      });
      const connected = (connections?.items ?? []).length > 0;

      /* 2. not connected → hand back a hosted OAuth link */
      if (!connected) {
        const link = await composio.connectedAccounts.link(userId, authConfigId);
        await ctx.runMutation(api.letterDeliveries.save, {
          leaseId,
          status: "connect_required",
          connectUrl: link.redirectUrl ?? undefined,
          recipient: recipientEmail,
          message: "Connect your Gmail once, then we drop the letter into your drafts.",
        });
        return { ok: false, reason: "connect_required", connectUrl: link.redirectUrl };
      }

      /* 3. connected → create the draft in the tenant's Gmail */
      const args: Record<string, unknown> = {
        subject: letter.subject,
        body: letter.body,
        is_html: false,
      };
      if (recipientEmail) args.recipient_email = recipientEmail;

      const result: any = await composio.tools.execute(DRAFT_TOOL, {
        userId,
        arguments: args,
        dangerouslySkipVersionCheck: true,
      });

      if (result?.successful === false || result?.error) {
        const error = String(result?.error ?? "Gmail draft creation failed");
        await ctx.runMutation(api.letterDeliveries.save, {
          leaseId,
          status: "error",
          recipient: recipientEmail,
          error: error.slice(0, 500),
        });
        return { ok: false, reason: error };
      }

      const draftId = extractDraftId(result?.data);
      await ctx.runMutation(api.letterDeliveries.save, {
        leaseId,
        status: "drafted",
        draftId,
        draftUrl: GMAIL_DRAFTS_URL,
        recipient: recipientEmail,
        message: "Draft created in your Gmail. Review the recipient and hit send.",
      });
      await ctx.runMutation(api.events.log, {
        leaseId,
        step: "composio",
        detail: `Gmail draft created${draftId ? ` (${draftId})` : ""}`,
      });
      return { ok: true, draftId };
    } catch (err: any) {
      const error = err?.message ?? "composio request failed";
      await ctx.runMutation(api.letterDeliveries.save, {
        leaseId,
        status: "error",
        recipient: recipientEmail,
        error: String(error).slice(0, 500),
      });
      return { ok: false, reason: error };
    }
  },
});
