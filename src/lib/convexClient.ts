import { ConvexReactClient } from "convex/react";

/**
 * Convex client. When VITE_CONVEX_URL is set (i.e. after `npx convex dev` has
 * written .env.local) the app runs fully live; otherwise it falls back to the
 * built-in sample data so the UI still works offline.
 */
export const convexUrl: string | undefined = import.meta.env.VITE_CONVEX_URL as
  | string
  | undefined;

export const convexClient: ConvexReactClient | null = convexUrl
  ? new ConvexReactClient(convexUrl)
  : null;

export const isLive = Boolean(convexClient);
