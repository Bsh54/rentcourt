import {
  FINDINGS,
  LETTER_BODY,
  OK_CLAUSES,
  SAMPLE_LEASE,
  TOTAL_RECOVERABLE_CENTS,
} from "../data/sample";
import type { ReportData } from "./types";

/** The static (no-Convex) demo payload: what the prototype showed. */
export function staticReportData(): ReportData {
  return {
    filename: SAMPLE_LEASE.filename,
    tenantName: SAMPLE_LEASE.tenant,
    landlordName: SAMPLE_LEASE.landlord,
    buildingName: SAMPLE_LEASE.building,
    monthlyRentCents: SAMPLE_LEASE.monthlyRentCents,
    clausesChecked: SAMPLE_LEASE.clausesChecked,
    totalRecoverableCents: TOTAL_RECOVERABLE_CENTS,
    findings: FINDINGS.map((f) => ({
      clauseNumber: f.clauseNumber,
      page: f.page,
      title: f.title,
      explanation: f.explanation,
      evidenceQuote: f.quote,
      citation: f.citation,
      sourceUrl: f.sourceUrl,
      sourceLabel: f.sourceLabel,
      estimatedValueCents: f.estimatedValueCents,
      severity: f.severity,
    })),
    okClauses: OK_CLAUSES.map((c) => ({
      clauseNumber: c.clauseNumber,
      page: c.page,
      text: c.text,
    })),
    letter: {
      subject: "Lease at Maple Apartments: 7 clauses that violate New York law",
      body: LETTER_BODY,
    },
    video: { status: "pending" },
    live: false,
    landlordCheck: null,
    hpdCheck: null,
    memory: null,
    voiceNotes: [],
    delivery: null,
  };
}

/** Live payload: Convex documents to ReportData. */
export function buildReportData(
  lease: any,
  findings: any[],
  clauses: any[],
  letter: any,
  video: any,
  check?: any,
  memory?: any,
  voiceNotes?: any[],
  hpdCheck?: any,
  delivery?: any,
): ReportData {
  const flagged = new Set(findings.map((f) => f.clauseNumber));
  const okClauses = clauses
    .filter((c) => !flagged.has(c.idx))
    .slice(0, 4)
    .map((c) => ({ clauseNumber: c.idx, page: c.page, text: c.text }));

  const sorted = [...findings].sort((a, b) => a.clauseNumber - b.clauseNumber);

  return {
    filename: lease.filename,
    tenantName: lease.tenantName ?? "Tenant",
    landlordName: lease.landlordName ?? "Landlord",
    buildingName: lease.buildingName ?? lease.filename,
    monthlyRentCents: lease.monthlyRentCents ?? 0,
    clausesChecked: lease.clausesChecked ?? clauses.length,
    totalRecoverableCents:
      lease.totalRecoverableCents ??
      sorted.reduce((s, f) => s + (f.estimatedValueCents ?? 0), 0),
    findings: sorted.map((f) => ({
      clauseNumber: f.clauseNumber,
      page: f.page,
      title: f.title,
      explanation: f.explanation,
      evidenceQuote: f.evidenceQuote,
      citation: f.citation,
      sourceUrl: f.sourceUrl,
      sourceLabel: f.sourceLabel,
      estimatedValueCents: f.estimatedValueCents,
      severity: f.severity,
    })),
    okClauses,
    letter: letter
      ? { subject: letter.subject, body: letter.body }
      : { subject: "", body: "" },
    video: video
      ? { status: video.status, url: video.url, script: video.script }
      : { status: "pending" },
    live: true,
    landlordCheck: check
      ? {
          status: check.status,
          provider: check.provider ?? "treg",
          summary: check.summary,
          error: check.error,
        }
      : null,
    memory: memory
      ? {
          status: memory.status,
          summary: memory.summary,
          supermemoryId: memory.supermemoryId,
          priorCount: memory.priorCount,
          landlord: memory.landlord,
        }
      : null,
    voiceNotes: (voiceNotes ?? []).map((n: any) => ({
      status: n.status,
      transcript: n.transcript,
      error: n.error,
    })),
    hpdCheck: hpdCheck
      ? {
          status: hpdCheck.status,
          summary: hpdCheck.summary,
          error: hpdCheck.error,
        }
      : null,
    delivery: delivery
      ? {
          status: delivery.status,
          draftUrl: delivery.draftUrl,
          connectUrl: delivery.connectUrl,
          recipient: delivery.recipient,
          message: delivery.message,
          error: delivery.error,
        }
      : null,
  };
}
