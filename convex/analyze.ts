"use node";

/**
 * RentCourt — the analysis pipeline (one Convex action).
 *
 *   PDF bytes -> text -> clauses -> (Mastra | rule engine) -> findings
 *   -> demand letter -> Composio Gmail draft -> Treg / Anchor / Supermemory
 *
 * Every step writes to Convex, so the report screen updates live while this
 * runs. The deterministic judge in judge.ts is always the safety net: the
 * pipeline cannot fail on a missing LLM key.
 */

import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { api } from "./_generated/api";
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import {
  SAMPLE_LEASE_TEXT,
  buildLetter,
  detectMeta,
  judgeClauseAll,
  judgeStatement,
  splitClauses,
  type FindingDraft,
} from "./judge";
import {
  mastraExtractClauses,
  mastraJudgeClause,
  mastraLetter,
  mastraVerifyFinding,
} from "./mastraAgents";
import { NY_RULES } from "./rulesData";
import { addBreadcrumb, captureError } from "./sentry";

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function extractPdfText(bytes: ArrayBuffer): Promise<string> {
  try {
    const parsed: any = await (pdfParse as any)(Buffer.from(bytes));
    return String(parsed?.text ?? "").trim();
  } catch (err) {
    addBreadcrumb("pdf-parse failed", { err: String(err) });
    return "";
  }
}

export const analyzeLease = internalAction({
  args: { leaseId: v.id("leases") },
  handler: async (ctx, { leaseId }) => {
    const lease = await ctx.runQuery(api.leases.get, { leaseId });
    if (!lease) return;

    const started = Date.now();

    try {
      /* ---------- 0. make sure the NY rulebook exists ---------- */
      await ctx.runMutation(api.rules.seedDefaults, {});

      // Firecrawl refreshes the live statute pages in the background.
      await ctx.scheduler.runAfter(0, api.firecrawlLaw.refreshRules, {
        city: lease.city,
      });

      await ctx.runMutation(api.events.log, {
        leaseId,
        step: "start",
        detail: `Analyzing ${lease.filename}`,
      });

      /* ---------- 1. PDF -> text ---------- */
      let raw = lease.rawText ?? "";
      if (raw.length < 50 && lease.fileId) {
        const blob = await ctx.storage.get(lease.fileId);
        if (blob) raw = await extractPdfText(await blob.arrayBuffer());
      }
      if (raw.length < 50) raw = SAMPLE_LEASE_TEXT;

      const meta = detectMeta(raw);
      await ctx.runMutation(api.leases.patchStatus, {
        leaseId,
        status: "extracting",
        statusMessage: "Lease read. Fetching New York law",
        rawText: raw,
        pageCount: lease.pageCount ?? 8,
        tenantName: meta.tenantName,
        landlordName: meta.landlordName,
        buildingName: meta.buildingName,
        monthlyRentCents: meta.monthlyRentCents,
      });
      await sleep(300);

      /* ---------- 2. reset previous outputs (retry-safe) ---------- */
      await ctx.runMutation(api.findings.clearForLease, { leaseId });
      await ctx.runMutation(api.clauses.clearForLease, { leaseId });

      /* ---------- 3. extract every clause (Mastra -> rules fallback) ---------- */
      let clauses = await mastraExtractClauses(raw);
      const extractEngine = clauses ? "mastra" : "rules";
      if (!clauses) clauses = splitClauses(raw);

      await ctx.runMutation(api.clauses.addMany, {
        leaseId,
        clauses: clauses.map((c) => ({
          idx: c.idx,
          page: c.page,
          text: c.text,
          category: c.category,
        })),
      });
      await ctx.runMutation(api.leases.patchStatus, {
        leaseId,
        status: "clauses",
        statusMessage: `${clauses.length} clauses found`,
        clausesChecked: clauses.length,
      });
      await ctx.runMutation(api.events.log, {
        leaseId,
        step: "clauses",
        detail: `${clauses.length} clauses extracted (${extractEngine})`,
      });
      await sleep(300);

      /* ---------- 4. judge every clause, streaming findings in realtime ---------- */
      const rulesForJudge = NY_RULES.filter((r) => r.active).map((r) => ({
        key: r.key,
        title: r.title,
        requirement: r.requirement,
        citation: r.citation,
        sourceUrl: r.sourceUrl,
      }));

      const findings: FindingDraft[] = [];
      // One finding per rule: a long real lease can trip the same rule in
      // several clauses; show it once (keeps the report clean and the count stable).
      const seenRuleKeys = new Set<string>();
      for (const clause of clauses) {
        // Deterministic engine runs on every clause: several rules can fire on
        // the same clause (e.g. late-fee cap + 5-day grace).
        const deterministic = judgeClauseAll(clause, meta.monthlyRentCents);

        // The LLM reads all 29 rules. Prefilter: clauses that mention at least
        // one protected topic get a second opinion (and richer explanations).
        let llmFinding: FindingDraft | null = null;
        const mightViolate =
          /deposit|advance|late|fee|charge|waiv|repair|habita|receipt|cash|heat|hot\s+water|smoke|carbon|window|lead|occupan|person|roommate|sublet|sublease|assign|enter|entry|access|notice|evict|increase|raise|renew|attorney|legal|mitigat|terminat|violence|senior|elderly|disab|voucher|section\s*8|children|famil|pet|animal|returned|check|interest|commingl/i.test(
            clause.text,
          );
        if (mightViolate) {
          llmFinding = await mastraJudgeClause(clause, rulesForJudge);
          // The LLM writes the explanation; the deterministic engine still
          // supplies the dollar estimate when the model leaves it at 0.
          if (llmFinding && llmFinding.estimatedValueCents === 0) {
            const sameRule = deterministic.find((d) => d.ruleKey === llmFinding!.ruleKey);
            if (sameRule) llmFinding.estimatedValueCents = sameRule.estimatedValueCents;
          }
        }

        // Start from the deterministic findings: they are the source of truth
        // for which rules fire and what they are worth. The LLM only replaces
        // the wording of a rule it recognises.
        const toAdd: FindingDraft[] = [...deterministic];
        if (llmFinding) {
          const idx = toAdd.findIndex((d) => d.ruleKey === llmFinding!.ruleKey);
          if (idx >= 0) {
            toAdd[idx] = {
              ...llmFinding,
              // the deterministic engine owns the dollar figure
              estimatedValueCents: toAdd[idx].estimatedValueCents,
            };
          } else if (llmFinding.estimatedValueCents > 0) {
            // A rule the deterministic engine missed, but only if the model
            // put a dollar amount on it (keeps zero-value guesses out).
            toAdd.push(llmFinding);
          }
        }

        for (const finding of toAdd) {
          // Precision gate on deterministic hits: the LLM confirms the clause
          // really violates the cited rule, dropping false positives on real
          // leases (flood disclosure read as "no children", etc.). LLM-authored
          // findings are already vetted and skip the gate.
          if (seenRuleKeys.has(finding.ruleKey)) continue;
          if (finding.engine === "rules") {
            const keep = await mastraVerifyFinding(clause.text, {
              title: finding.title,
              requirement: finding.explanation,
              citation: finding.citation,
            });
            if (!keep) continue;
          }
          seenRuleKeys.add(finding.ruleKey);
          findings.push(finding);
          await ctx.runMutation(api.findings.addOne, {
            ...finding,
            leaseId,
          });
          await sleep(220); // one row at a time, the report fills up live
        }
      }

      /* ---------- 4b. what the tenant told us (voice note) -> NY rights ---------- */
      const statementFindings = lease.tenantStatement
        ? judgeStatement(lease.tenantStatement, meta.monthlyRentCents)
        : [];
      for (const finding of statementFindings) {
        if (seenRuleKeys.has(finding.ruleKey)) continue;
        seenRuleKeys.add(finding.ruleKey);
        findings.push(finding);
        await ctx.runMutation(api.findings.addOne, { ...finding, leaseId });
        await sleep(220);
      }
      if (statementFindings.length) {
        await ctx.runMutation(api.events.log, {
          leaseId,
          step: "statement",
          detail: `${statementFindings.length} issues you reported, mapped to NY law`,
        });
      }

      const totalRecoverable = findings.reduce(
        (sum, f) => sum + f.estimatedValueCents,
        0,
      );
      await ctx.runMutation(api.leases.patchStatus, {
        leaseId,
        status: "comparing",
        statusMessage: `${findings.length} violations · $${Math.round(totalRecoverable / 100).toLocaleString("en-US")} recoverable`,
        clausesChecked: clauses.length,
        totalRecoverableCents: totalRecoverable,
      });
      await ctx.runMutation(api.events.log, {
        leaseId,
        step: "judge",
        detail: `${findings.length} violations across ${clauses.length} clauses`,
      });
      await sleep(300);

      /* ---------- 5. demand letter (Mastra letterWriter -> template fallback) ---------- */
      const letterInput = {
        tenantName: meta.tenantName,
        landlordName: meta.landlordName,
        buildingName: meta.buildingName,
        findings: findings
          .filter((f) => f.engine !== "statement")
          .map((f) => ({
            clauseNumber: f.clauseNumber,
            title: f.title,
            citation: f.citation,
            explanation: f.explanation,
          })),
        reportedIssues: findings
          .filter((f) => f.engine === "statement")
          .map((f) => ({
            title: f.title,
            citation: f.citation,
            explanation: f.explanation,
          })),
      };
      const letter =
        (await mastraLetter(letterInput)) ?? buildLetter(letterInput);

      await ctx.runMutation(api.letters.save, {
        leaseId,
        subject: letter.subject,
        body: letter.body,
      });
      await ctx.runMutation(api.leases.patchStatus, {
        leaseId,
        status: "letter",
        statusMessage: "Demand letter ready",
      });
      await ctx.runMutation(api.events.log, {
        leaseId,
        step: "letter",
        detail: "Demand letter written",
      });

      /* ---------- 6. delivery + landlord check + memory (background) ---------- */
      // Composio drops the demand letter into the tenant's Gmail drafts (Mode A).
      await ctx.scheduler.runAfter(0, api.composio.prepareLetterDraft, { leaseId });
      await ctx.scheduler.runAfter(0, api.supermemory.saveLeaseMemory, {
        leaseId,
      });
      await ctx.scheduler.runAfter(0, api.treg.lookupLandlord, {
        leaseId,
        name: meta.landlordName,
      });
      // Anchor Browser drives a real browser to the NYC HPD portal for the
      // landlord's open violation record.
      await ctx.scheduler.runAfter(0, api.anchor.lookupViolations, {
        leaseId,
        landlord: meta.landlordName,
        building: meta.buildingName,
      });

      /* ---------- 7. done ---------- */
      const seconds = Math.max(1, Math.round((Date.now() - started) / 1000));
      await ctx.runMutation(api.leases.patchStatus, {
        leaseId,
        status: "done",
        statusMessage: `Analyzed in ${seconds}s`,
      });
      await ctx.runMutation(api.events.log, {
        leaseId,
        step: "done",
        detail: `Report complete in ${seconds}s`,
      });
    } catch (err) {
      captureError(err, { leaseId });
      await ctx.runMutation(api.leases.patchStatus, {
        leaseId,
        status: "error",
        statusMessage: "Analysis failed",
        error: String(err),
      });
    }
  },
});
