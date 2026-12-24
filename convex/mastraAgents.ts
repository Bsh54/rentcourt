"use node";

/**
 * RentCourt — Mastra agents.
 *
 * Three agents, one per stage of the pipeline:
 *   clauseExtractor → reads the lease and returns numbered clauses (verbatim)
 *   clauseJudge     → compares one clause to the New York rulebook
 *   letterWriter    → writes the demand letter to the landlord
 *
 * When no model key is present (or the call fails), the deterministic engine in
 * judge.ts takes over — the demo never depends on an LLM being reachable.
 */

import { Agent } from "@mastra/core/agent";
import {
  categorize,
  type ClauseDraft,
  type FindingDraft,
} from "./judge";
import { sourceLabel } from "./rulesData";

/**
 * LLM provider — RodiumAI gateway (OpenAI-compatible endpoint at
 * https://api.rodiumai.io/v1, same rd_sk_… key for every model), with a direct
 * provider fallback if a native ANTHROPIC_API_KEY / OPENAI_API_KEY is set.
 *
 * Mastra accepts an OpenAI-compatible config object, so the same @mastra/core
 * Agent class talks to Rodium with no extra SDK.
 */
const RODIUM_URL = process.env.RODIUM_BASE_URL || "https://api.rodiumai.io/v1";

function modelConfig(modelId: string): any {
  const rodiumKey = process.env.RODIUM_API_KEY;
  if (rodiumKey) {
    return {
      providerId: "openai-compatible",
      modelId,
      url: RODIUM_URL,
      apiKey: rodiumKey,
      api: "chat",
    };
  }
  return modelId;
}

// Defaults: Claude Haiku for extraction + judging, Claude Sonnet for the letter.
// AI_MODEL / AI_MODEL_LETTER override both (the deployment runs zai/glm-4.7-flash).
const JUDGE_MODEL =
  process.env.AI_MODEL || "anthropic/claude-haiku-4-5-20251001";
const LETTER_MODEL =
  process.env.AI_MODEL_LETTER || "anthropic/claude-sonnet-4-6";

export function llmEnabled(): boolean {
  return Boolean(
    process.env.RODIUM_API_KEY ||
      process.env.ANTHROPIC_API_KEY ||
      process.env.OPENAI_API_KEY ||
      process.env.MASTRA_GATEWAY_API_KEY,
  );
}

const EXTRACTOR_INSTRUCTIONS = `You extract clauses from a residential lease. Answer ONLY with JSON.
Every "text" must be an EXACT substring of the lease (copy it verbatim, no paraphrase).
Output shape: {"clauses":[{"idx":4,"page":2,"text":"...","category":"deposit"}]}
Categories: deposit, rent, late_fee, fees, repairs, habitability, entry, pets, termination, sublease, other.`;

const JUDGE_INSTRUCTIONS = `You are a New York tenant-rights analyst. You receive one lease clause and the applicable New York rules.
Answer ONLY with JSON, using exactly this shape:
{"verdict":"violation"|"unclear","ruleKey":"ny_...","severity":"high"|"medium"|"low","title":"<the violation in 6-9 words, e.g. 'Deposit return takes 60 days, not 14'>","explanation":"<2 sentences>","citation":"...","sourceUrl":"...","estimatedValueCents":0}
Use ONLY the rules and citations you were given. If no rule applies, verdict = "unclear". Never invent a statute.
Before flagging, check that the clause actually contradicts the rule:
- Subletting "with the landlord's prior written consent" is compliant. Flag only an outright ban or consent withheld arbitrarily.
- A grace period of 5 days or more, a fee of $20 or less, a 14-day (or longer) deposit return and a 1-month deposit are compliant.
- Ignore boilerplate: governing law, entire agreement, insurance, ACH payment, standard entry on reasonable notice.
Do not use em dashes. Use commas, colons or full stops.`;

const LETTER_INSTRUCTIONS = `You write formal demand letters to New York landlords.
Cite every clause number and the exact statute for each violation. Be short, firm and precise.
If "reportedIssues" are present, add a short paragraph raising them as conditions the tenant has
experienced (not lease clauses), citing the statute given for each. Never invent a statute.
Answer ONLY with JSON: {"subject":"...","body":"..."}
Do not use em dashes. Use commas, colons or full stops.`;

export const clauseExtractor = new Agent({
  id: "clause-extractor",
  name: "clauseExtractor",
  instructions: EXTRACTOR_INSTRUCTIONS,
  model: modelConfig(JUDGE_MODEL),
});

export const clauseJudge = new Agent({
  id: "clause-judge",
  name: "clauseJudge",
  instructions: JUDGE_INSTRUCTIONS,
  model: modelConfig(JUDGE_MODEL),
});

export const letterWriter = new Agent({
  id: "letter-writer",
  name: "letterWriter",
  instructions: LETTER_INSTRUCTIONS,
  model: modelConfig(LETTER_MODEL),
});

/* ------------------------------------------------------------------ */

function extractJson(raw: string): any | null {
  if (!raw) return null;
  const cleaned = raw.replace(/```(?:json)?/gi, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

/** LLM clause extraction. Returns null when the LLM is off or the JSON is bad. */
export async function mastraExtractClauses(raw: string): Promise<ClauseDraft[] | null> {
  if (!llmEnabled()) return null;
  try {
    const res: any = await clauseExtractor.generate(
      `Extract every numbered clause from this New York residential lease:\n\n${raw.slice(0, 24000)}`,
    );
    const text: string = typeof res === "string" ? res : (res?.text ?? "");
    const parsed = extractJson(text);
    const list = parsed?.clauses;
    if (!Array.isArray(list) || list.length === 0) return null;

    // guardrail: the quote must appear in the lease. Compare on whitespace-
    // normalized text, because pdf-parse scatters odd spaces and line breaks
    // that would break an exact substring match on a real PDF.
    const norm = (s: string) => s.replace(/\s+/g, " ").trim();
    const rawNorm = norm(raw);

    const out: ClauseDraft[] = [];
    for (const c of list) {
      if (typeof c?.text !== "string" || c.text.length < 8) continue;
      if (!rawNorm.includes(norm(c.text))) continue;
      const idx = Number.isFinite(Number(c.idx)) ? Number(c.idx) : out.length + 1;
      out.push({
        idx,
        page: Number.isFinite(Number(c.page)) ? Number(c.page) : Math.max(1, Math.ceil(idx / 3)),
        text: c.text.replace(/\s+/g, " ").trim(),
        category: typeof c.category === "string" ? c.category : categorize(c.text),
      });
    }
    return out.length ? out : null;
  } catch {
    return null;
  }
}

/** LLM clause judgement. Returns null when the LLM is off or the JSON is bad. */
export async function mastraJudgeClause(
  clause: ClauseDraft,
  rules: Array<{ key: string; title: string; requirement: string; citation: string; sourceUrl: string }>,
): Promise<FindingDraft | null> {
  if (!llmEnabled()) return null;
  try {
    const prompt = [
      "RULES:",
      JSON.stringify(rules, null, 2),
      "",
      `CLAUSE ${clause.idx} (page ${clause.page}, category ${clause.category}):`,
      clause.text,
    ].join("\n");
    const res: any = await clauseJudge.generate(prompt);
    const text: string = typeof res === "string" ? res : (res?.text ?? "");
    const p = extractJson(text);
    if (!p || p.verdict !== "violation" || typeof p.ruleKey !== "string") return null;

    const rule = rules.find((r) => r.key === p.ruleKey);
    if (!rule) return null; // never invent a statute
    return {
      clauseNumber: clause.idx,
      page: clause.page,
      ruleKey: rule.key,
      verdict: "violation",
      severity: p.severity === "high" || p.severity === "low" ? p.severity : "medium",
      title: typeof p.title === "string" && p.title ? p.title : rule.title,
      explanation: typeof p.explanation === "string" && p.explanation ? p.explanation : rule.requirement,
      evidenceQuote: clause.text,
      citation: rule.citation,
      sourceUrl: rule.sourceUrl,
      sourceLabel: sourceLabel(rule.sourceUrl),
      estimatedValueCents: Number.isFinite(Number(p.estimatedValueCents))
        ? Math.max(0, Math.round(Number(p.estimatedValueCents)))
        : 0,
      engine: "mastra",
    };
  } catch {
    return null;
  }
}

/**
 * Precision gate: does this clause REALLY violate the cited rule? The
 * deterministic engine is tuned to the sample and over-fires on real leases
 * (a flood disclosure read as "no children", an abandonment clause read as a
 * short eviction notice). The LLM confirms or rejects the specific cited rule
 * against the clause text. It can only say yes or no on a rule we already
 * picked, so it never invents a statute. Returns true when the LLM is off or
 * unsure, so a missing key never silently drops real findings.
 */
export async function mastraVerifyFinding(
  clauseText: string,
  rule: { title: string; requirement: string; citation: string },
): Promise<boolean> {
  if (!llmEnabled()) return true;
  try {
    const prompt = [
      "Does the LEASE CLAUSE below actually violate this specific New York rule?",
      `RULE: ${rule.title}`,
      `WHAT THE RULE REQUIRES: ${rule.requirement}`,
      `CITATION: ${rule.citation}`,
      "",
      "CLAUSE:",
      clauseText,
      "",
      'Answer ONLY JSON: {"violates": true} or {"violates": false}.',
      "Say true ONLY if the clause itself clearly contradicts what the rule requires.",
      "Say false for disclosures, definitions, abandonment clauses, lawful guest or",
      "occupancy terms, and anything that already complies or is merely related.",
    ].join("\n");
    const res: any = await clauseJudge.generate(prompt);
    const text: string = typeof res === "string" ? res : (res?.text ?? "");
    const p = extractJson(text);
    if (!p || typeof p.violates !== "boolean") return true; // unsure -> keep
    return p.violates;
  } catch {
    return true; // never drop a finding because the check failed
  }
}

/** LLM letter. Returns null when the LLM is off or the JSON is bad. */
export async function mastraLetter(args: {
  tenantName: string;
  landlordName: string;
  buildingName: string;
  findings: Array<{ clauseNumber: number; title: string; citation: string; explanation: string }>;
  reportedIssues?: Array<{ title: string; citation: string; explanation: string }>;
}): Promise<{ subject: string; body: string } | null> {
  if (!llmEnabled()) return null;
  try {
    const prompt = JSON.stringify(args, null, 2);
    const res: any = await letterWriter.generate(prompt);
    const text: string = typeof res === "string" ? res : (res?.text ?? "");
    const p = extractJson(text);
    if (!p || typeof p.body !== "string" || p.body.length < 40) return null;
    return {
      subject: typeof p.subject === "string" ? p.subject : "Lease violations",
      body: p.body,
    };
  } catch {
    return null;
  }
}
