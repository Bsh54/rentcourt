"use node";

/**
 * RentCourt — Sentry.
 *
 * Errors inside the analysis pipeline are reported to Sentry with the lease id
 * so a failed PDF is visible instead of silently stuck. No DSN → no-op.
 */

import * as Sentry from "@sentry/node";
import { v } from "convex/values";
import { action } from "./_generated/server";

let initialised = false;

function ensureInit() {
  if (initialised) return;
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;
  Sentry.init({
    dsn,
    environment: process.env.CONVEX_DEPLOYMENT ?? "development",
    tracesSampleRate: 0.2,
  });
  initialised = true;
}

export function captureError(err: unknown, extra: Record<string, unknown> = {}) {
  if (!process.env.SENTRY_DSN) return;
  ensureInit();
  try {
    Sentry.captureException(err, { extra });
  } catch {
    /* never throw from telemetry */
  }
}

export function addBreadcrumb(message: string, data?: Record<string, unknown>) {
  if (!process.env.SENTRY_DSN) return;
  ensureInit();
  try {
    Sentry.addBreadcrumb({ message, data });
  } catch {
    /* never throw from telemetry */
  }
}

/** Connectivity check: sends one test event and waits for the transport to flush. */
export const testEvent = action({
  args: { leaseId: v.optional(v.string()) },
  handler: async (_ctx, { leaseId }) => {
    if (!process.env.SENTRY_DSN) return { ok: false, reason: "SENTRY_DSN not set" };
    ensureInit();
    const eventId = Sentry.captureException(new Error("RentCourt Sentry connectivity test"), {
      extra: { leaseId: leaseId ?? "test", source: "sentry.testEvent" },
      tags: { source: "sentry.testEvent" },
    });
    const flushed = await Sentry.flush(3000);
    return { ok: true, eventId, flushed };
  },
});
