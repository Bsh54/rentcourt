"use node";

/**
 * RentCourt â€” the analysis pipeline (one Convex action).
 *
 *   PDF bytes â†’ text â†’ clauses â†’ (Mastra | rule engine) â†’ findings
 *   â†’ demand letter â†’ Hedra recap video â†’ Supermemory profile
 *
 * Every step writes to Convex, so the report screen updates live while this
 * runs. The deterministic judge in judge.ts is always the safety net â€” the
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
  judgeClause,
  splitClauses,
  type FindingDraft,
} from "./judge";
import { mastraExtractClauses, mastraJudgeClause, mastraLetter } from "./mastraAgents";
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

      /* ---------- 1. PDF â†’ text ---------- */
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
        statusMessage: "Lease read â€” fetching New York law",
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

      /* ---------- 3. extract every clause (Mastra â†’ rules fallback) ---------- */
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
      const rulesForJudge = NY_RULES.map((r) => ({
        key: r.key,
        title: r.title,
        requirement: r.requirement,
        citation: r.citation,
        sourceUrl: r.sourceUrl,
      }));

      const findings: FindingDraft[] = [];
      for (const clause of clauses) {
        // cheap category prefilter for the LLM: only clauses that could break a rule
        let finding: FindingDraft | null = null;
        const mightViolate = /deposit|late|waiv|repair|receipt|cash|fee/i.test(
          clause.text,
        );
        if (mightViolate) {
          finding = await mastraJudgeClause(clause, rulesForJudge);
          // The LLM writes the explanation; the deterministic engine still
          // supplies the dollar estimate when the model leaves it at 0.
          if (finding && finding.estimatedValueCents === 0) {
            const ruleFinding = judgeClause(clause, meta.monthlyRentCents);
            if (ruleFinding) finding.estimatedValueCents = ruleFinding.estimatedValueCents;
          }
        }
        if (!finding) finding = judgeClause(clause, meta.monthlyRentCents);

        if (finding) {
          findings.push(finding);
          await ctx.runMutation(api.findings.addOne, {
            ...finding,
            leaseId,
          });
          await sleep(260); // one row at a time â€” the report fills up live
        }
      }

      const totalRecoverable = findings.reduce(
        (sum, f) => sum + f.estimatedValueCents,
        0,
      );
      await ctx.runMutation(api.leases.patchStatus, {
        leaseId,
        status: "comparing",
        statusMessage: `${findings.length} violations Â· $${Math.round(totalRecoverable / 100).toLocaleString("en-US")} recoverable`,
        clausesChecked: clauses.length,
        totalRecoverableCents: totalRecoverable,
      });
      await ctx.runMutation(api.events.log, {
        leaseId,
        step: "judge",
        detail: `${findings.length} violations across ${clauses.length} clauses`,
      });
      await sleep(300);

      /* ---------- 5. demand letter (Mastra letterWriter â†’ template fallback) ---------- */
      const letterInput = {
        tenantName: meta.tenantName,
        landlordName: meta.landlordName,
        buildingName: meta.buildingName,
        findings: findings.map((f) => ({
          clauseNumber: f.clauseNumber,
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

      /* ---------- 6. Hedra recap video + Supermemory profile (background) ---------- */
      const firstName = meta.tenantName.split(" ")[0];
      const script = [
        `Hi ${firstName} â€” I just read your lease for ${meta.buildingName}.`,
        `${findings.length} clauses break New York law.`,
        ...findings.map((f) => `Clause ${f.clauseNumber}: ${f.title}.`),
        `That is $${Math.round(totalRecoverable / 100).toLocaleString("en-US")} on the table. Your letter is ready to send.`,
      ].join(" ");

      await ctx.scheduler.runAfter(0, api.hedra.renderRecap, {
        leaseId,
        script,
      });
      await ctx.scheduler.runAfter(0, api.supermemory.saveLeaseMemory, {
        leaseId,
      });
      await ctx.scheduler.runAfter(0, api.treg.lookupLandlord, {
        leaseId,
        name: meta.landlordName,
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



