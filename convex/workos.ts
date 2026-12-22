"use node";

/**
 * RentCourt — WorkOS AuthKit.
 *
 * Sign-in for tenants: `getAuthorizationUrl` returns the AuthKit hosted login
 * URL (the browser hits it, AuthKit redirects back with a code). Identity is
 * then mapped to `users` + `leases` — one tenant, one case file.
 */

import { v } from "convex/values";
import { action } from "./_generated/server";
import { WorkOS } from "@workos-inc/node";

export const getAuthorizationUrl = action({
  args: { redirectUri: v.string() },
  handler: async (_ctx, { redirectUri }) => {
    const apiKey = process.env.WORKOS_API_KEY;
    const clientId = process.env.WORKOS_CLIENT_ID;
    if (!apiKey || !clientId) {
      return { ok: false, url: null as string | null, reason: "WORKOS_API_KEY / WORKOS_CLIENT_ID not set" };
    }
    try {
      const workos = new WorkOS(apiKey);
      const url = workos.userManagement.getAuthorizationUrl({
        provider: "authkit",
        clientId,
        redirectUri,
      });
      return { ok: true, url, reason: null as string | null };
    } catch (err: any) {
      return { ok: false, url: null as string | null, reason: err?.message ?? "workos failed" };
    }
  },
});
