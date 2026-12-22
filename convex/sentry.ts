"use node";

/**
 * RentCourt — Sentry.
 *
 * Errors inside the analysis pipeline are reported to Sentry with the lease id
 * so a failed PDF is visible instead of silently stuck. No DSN → no-op.
 */

import * as Sentry from "@sentry/node";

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
