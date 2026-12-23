/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as agent from "../agent.js";
import type * as analyze from "../analyze.js";
import type * as assemblyai from "../assemblyai.js";
import type * as clauses from "../clauses.js";
import type * as events from "../events.js";
import type * as findings from "../findings.js";
import type * as firecrawlLaw from "../firecrawlLaw.js";
import type * as hedra from "../hedra.js";
import type * as http from "../http.js";
import type * as judge from "../judge.js";
import type * as landlordChecks from "../landlordChecks.js";
import type * as leases from "../leases.js";
import type * as letters from "../letters.js";
import type * as mastraAgents from "../mastraAgents.js";
import type * as memories from "../memories.js";
import type * as photon from "../photon.js";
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
  agent: typeof agent;
  analyze: typeof analyze;
  assemblyai: typeof assemblyai;
  clauses: typeof clauses;
  events: typeof events;
  findings: typeof findings;
  firecrawlLaw: typeof firecrawlLaw;
  hedra: typeof hedra;
  http: typeof http;
  judge: typeof judge;
  landlordChecks: typeof landlordChecks;
  leases: typeof leases;
  letters: typeof letters;
  mastraAgents: typeof mastraAgents;
  memories: typeof memories;
  photon: typeof photon;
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

export declare const components: {
  photon: import("@photon-ai/convex/_generated/component.js").ComponentApi<"photon">;
};
