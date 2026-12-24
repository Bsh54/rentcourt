/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as analyze from "../analyze.js";
import type * as anchor from "../anchor.js";
import type * as assemblyai from "../assemblyai.js";
import type * as clauses from "../clauses.js";
import type * as composio from "../composio.js";
import type * as events from "../events.js";
import type * as findings from "../findings.js";
import type * as firecrawlLaw from "../firecrawlLaw.js";
import type * as hpdChecks from "../hpdChecks.js";
import type * as judge from "../judge.js";
import type * as landlordChecks from "../landlordChecks.js";
import type * as leases from "../leases.js";
import type * as letterDeliveries from "../letterDeliveries.js";
import type * as letters from "../letters.js";
import type * as mastraAgents from "../mastraAgents.js";
import type * as memories from "../memories.js";
import type * as profiles from "../profiles.js";
import type * as rules from "../rules.js";
import type * as rulesData from "../rulesData.js";
import type * as sentry from "../sentry.js";
import type * as stack from "../stack.js";
import type * as supermemory from "../supermemory.js";
import type * as treg from "../treg.js";
import type * as users from "../users.js";
import type * as videos from "../videos.js";
import type * as voiceNotes from "../voiceNotes.js";
import type * as workos from "../workos.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  analyze: typeof analyze;
  anchor: typeof anchor;
  assemblyai: typeof assemblyai;
  clauses: typeof clauses;
  composio: typeof composio;
  events: typeof events;
  findings: typeof findings;
  firecrawlLaw: typeof firecrawlLaw;
  hpdChecks: typeof hpdChecks;
  judge: typeof judge;
  landlordChecks: typeof landlordChecks;
  leases: typeof leases;
  letterDeliveries: typeof letterDeliveries;
  letters: typeof letters;
  mastraAgents: typeof mastraAgents;
  memories: typeof memories;
  profiles: typeof profiles;
  rules: typeof rules;
  rulesData: typeof rulesData;
  sentry: typeof sentry;
  stack: typeof stack;
  supermemory: typeof supermemory;
  treg: typeof treg;
  users: typeof users;
  videos: typeof videos;
  voiceNotes: typeof voiceNotes;
  workos: typeof workos;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
