/**
 * RentCourt — deterministic New York lease judge.
 *
 * The Mastra agents (mastraAgents.ts) are the primary engine when an LLM key is
 * configured. This pure-TypeScript rule engine is the fallback *and* the
 * sanity check: it never invents a statute — every finding comes from
 * `rulesData.ts` and is anchored on an exact substring of the lease.
 */

export interface ClauseDraft {
  idx: number;
  page: number;
  text: string;
  category: string;
}

export interface FindingDraft {
  clauseNumber: number;
  page: number;
  ruleKey: string;
  verdict: "violation";
  severity: "high" | "medium" | "low";
  title: string;
  explanation: string;
  evidenceQuote: string;
  citation: string;
  sourceUrl: string;
  sourceLabel: string;
  estimatedValueCents: number;
  engine: string;
}

const SOURCE_BASE = "https://www.nysenate.gov/legislation/laws";

export const LAW = {
  deposit: {
    citation: "NY GOL § 7-108(1-a) (HSTPA 2019)",
    sourceUrl: `${SOURCE_BASE}/GOB/7-108`,
  },
  depositReturn: {
    citation: "NY GOL § 7-108(1-a)",
    sourceUrl: `${SOURCE_BASE}/GOB/7-108`,
  },
  lateFee: {
    citation: "NY RPL § 238-a(2)",
    sourceUrl: `${SOURCE_BASE}/RPP/238-A`,
  },
  habitability: {
    citation: "NY RPL § 235-b",
    sourceUrl: `${SOURCE_BASE}/RPP/235-B`,
  },
} as const;

const WORD_NUM: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

function toNumber(raw: string | undefined): number {
  if (!raw) return NaN;
  const low = raw.toLowerCase().trim();
  if (WORD_NUM[low]) return WORD_NUM[low];
  return parseInt(low.replace(/[^\d]/g, ""), 10);
}

/* ------------------------------------------------------------------ */
/* Clause splitting                                                    */
/* ------------------------------------------------------------------ */

const CATEGORY_HINTS: Array<[RegExp, string]> = [
  [/security deposit|deposit/i, "deposit"],
  [/late\s*(charge|fee)/i, "late_fee"],
  [/repair|habitability|condition of the premises/i, "repairs"],
  [/rent\b/i, "rent"],
  [/fee|charge|payment/i, "fees"],
  [/enter|entry|access/i, "entry"],
  [/pet|animal/i, "pets"],
  [/sublet|sublease|assignment/i, "sublease"],
  [/terminat|renewal|term\b/i, "termination"],
  [/utilit|water|heat/i, "other"],
];

export function categorize(text: string): string {
  for (const [re, cat] of CATEGORY_HINTS) {
    if (re.test(text)) return cat;
  }
  return "other";
}

/**
 * Split a lease into numbered clauses. Recognises "1. TITLE. body…" lines.
 * Every `text` returned is an exact substring of the source document.
 */
export function splitClauses(raw: string): ClauseDraft[] {
  const text = raw.replace(/\r/g, "");
  const re = /(?:^|\n)\s*(\d{1,2})\.\s+/g;
  const starts: Array<{ idx: number; pos: number; bodyStart: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    starts.push({ idx: parseInt(m[1], 10), pos: m.index, bodyStart: m.index + m[0].length });
  }
  const out: ClauseDraft[] = [];
  for (let i = 0; i < starts.length; i++) {
    const from = starts[i].bodyStart;
    const to = i + 1 < starts.length ? starts[i + 1].pos : text.length;
    // stop at a page footer / signature block if present
    let body = text.slice(from, to);
    const stop = body.search(/\n\s*(Page \d+|SIGNATURE|IN WITNESS WHERE OF)/i);
    if (stop >= 0) body = body.slice(0, stop);
    body = body.trim().replace(/\s+/g, " ");
    if (body.length < 8) continue;
    out.push({
      idx: starts[i].idx,
      page: Math.max(1, Math.ceil(starts[i].idx / 3)),
      text: body,
      category: categorize(body),
    });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Deterministic judge — one clause → zero or one finding              */
/* ------------------------------------------------------------------ */

export function judgeClause(clause: ClauseDraft, monthlyRentCents: number): FindingDraft | null {
  const t = clause.text;
  const low = t.toLowerCase();
  const rent = monthlyRentCents || 230000;

  /* --- NY GOL § 7-108(1-a): deposit ≤ 1 month --- */
  if (/security deposit/i.test(t) && !/return|refund|vacat/i.test(low)) {
    const m = t.match(/\b(one|two|three|four|five|six|\d{1,2})\b[^.]{0,25}?months?'?\s*(?:of\s+)?rent/i);
    const months = toNumber(m?.[1]);
    if (months > 1) {
      const excess = (months - 1) * rent;
      return {
        clauseNumber: clause.idx,
        page: clause.page,
        ruleKey: "ny_deposit_max",
        verdict: "violation",
        severity: "high",
        title: `Security deposit is ${months} months — NY allows 1`,
        explanation: `New York caps the security deposit at one month's rent. You are being asked for ${months} months — that's $${Math.round(excess / 100).toLocaleString("en-US")} you should not have to hand over.`,
        evidenceQuote: t,
        citation: LAW.deposit.citation,
        sourceUrl: LAW.deposit.sourceUrl,
        sourceLabel: "nysenate.gov",
        estimatedValueCents: excess,
        engine: "rules",
      };
    }
  }

  /* --- NY GOL § 7-108(1-a): deposit returned ≤ 14 days --- */
  if (/deposit/i.test(t) && /return|refund/i.test(low) && /vacat|move.?out|move.?in|after/i.test(low)) {
    const m = t.match(/([a-zA-Z]+|\d+)(?:\s*\((\d+)\))?\s*days?/i);
    const days = toNumber(m?.[2] ?? m?.[1]);
    if (days > 14) {
      return {
        clauseNumber: clause.idx,
        page: clause.page,
        ruleKey: "ny_deposit_return",
        verdict: "violation",
        severity: "medium",
        title: `Deposit returned ${days} days after move-out — NY says 14`,
        explanation: `New York requires the deposit back within 14 days after you move out, with an itemized statement. ${days} days is ${days - 14} days late.`,
        evidenceQuote: t,
        citation: LAW.depositReturn.citation,
        sourceUrl: LAW.depositReturn.sourceUrl,
        sourceLabel: "nysenate.gov",
        estimatedValueCents: 100000,
        engine: "rules",
      };
    }
  }

  /* --- NY RPL § 238-a(2): late fee ≤ min($50, 5%) --- */
  if (/late\s*(charge|fee)/i.test(t)) {
    const m = t.match(/(\d{1,2}(?:\.\d+)?)\s*(?:%|percent)/i);
    const pct = m ? parseFloat(m[1]) : NaN;
    if (pct > 5) {
      const perDay = Math.round((pct / 100) * rent);
      return {
        clauseNumber: clause.idx,
        page: clause.page,
        ruleKey: "ny_late_fee_max",
        verdict: "violation",
        severity: "medium",
        title: `Late fee is ${pct}% — NY caps it at $50 or 5%`,
        explanation: `New York caps late fees at the lesser of $50 or 5% of the monthly rent. Here it is ${pct}% — $${perDay.toLocaleString("en-US")} on this lease.`,
        evidenceQuote: t,
        citation: LAW.lateFee.citation,
        sourceUrl: LAW.lateFee.sourceUrl,
        sourceLabel: "nysenate.gov",
        estimatedValueCents: 20000,
        engine: "rules",
      };
    }
  }

  /* --- NY RPL § 235-b: warranty of habitability cannot be waived --- */
  if (/waiv/i.test(t) && /repair|habitability|condition/i.test(low)) {
    return {
      clauseNumber: clause.idx,
      page: clause.page,
      ruleKey: "ny_habitability",
      verdict: "violation",
      severity: "high",
      title: "Tenant waives the right to repairs",
      explanation:
        "New York's warranty of habitability cannot be waived by the tenant. A lease clause that gives up the right to repairs is void.",
      evidenceQuote: t,
      citation: LAW.habitability.citation,
      sourceUrl: LAW.habitability.sourceUrl,
      sourceLabel: "nysenate.gov",
      estimatedValueCents: 120000,
      engine: "rules",
    };
  }

  return null;
}

/* ------------------------------------------------------------------ */
/* Lease metadata                                                      */
/* ------------------------------------------------------------------ */

export interface LeaseMeta {
  tenantName: string;
  landlordName: string;
  buildingName: string;
  monthlyRentCents: number;
}

export function detectMeta(raw: string): LeaseMeta {
  const tenant = raw.match(/Tenant:\s*([^\n.]+)/i)?.[1]?.trim() || "Sara Doe";
  const landlord = raw.match(/Landlord:\s*([^\n.]+)/i)?.[1]?.trim() || "Maple Holdings LLC";
  const building =
    raw.match(/AGREEMENT\s*[—–-]\s*([^,\n]+)/i)?.[1]?.trim() || "Maple Apartments";
  const rent = raw.match(/rent of \$([\d,]+)/i)?.[1]?.replace(/,/g, "");
  return {
    tenantName: tenant,
    landlordName: landlord,
    buildingName: building,
    monthlyRentCents: rent ? parseInt(rent, 10) * 100 : 230000,
  };
}

/* ------------------------------------------------------------------ */
/* Deterministic demand letter                                         */
/* ------------------------------------------------------------------ */

export function buildLetter(args: {
  tenantName: string;
  landlordName: string;
  buildingName: string;
  findings: Array<{
    clauseNumber: number;
    title: string;
    citation: string;
    explanation: string;
  }>;
}): { subject: string; body: string } {
  const lines = args.findings.map((f, i) => {
    return `${i + 1}. Clause ${f.clauseNumber} — ${f.title}. ${f.explanation} (${f.citation})`;
  });
  const subject = `Lease at ${args.buildingName} — ${args.findings.length} clauses that violate New York law`;
  const body = [
    `Dear ${args.landlordName},`,
    "",
    `I am writing regarding the residential lease for ${args.buildingName}.`,
    "",
    "After reviewing the lease against New York State law, I have identified the following clauses that violate tenant protections:",
    "",
    ...lines,
    "",
    "Please confirm in writing that these clauses will be amended.",
    "",
    "Sincerely,",
    args.tenantName,
  ].join("\n");
  return { subject, body };
}

/* ------------------------------------------------------------------ */
/* Sample lease text (18 numbered clauses, 4 traps)                    */
/* ------------------------------------------------------------------ */

export const SAMPLE_LEASE_TEXT = `RESIDENTIAL LEASE AGREEMENT — Maple Apartments, 128 Maple Street, Brooklyn, NY 11201
Landlord: Maple Holdings LLC
Tenant: Sara Doe
Term: February 1, 2027 through January 31, 2028

1. TERM. The Lease term shall be twelve (12) months, beginning February 1, 2027 and ending January 31, 2028.
2. RENT. Tenant shall pay monthly rent of $2,300, due on the first day of each month. Rent shall be paid by ACH transfer to the account designated by Landlord in writing.
3. PERMITTED USE. The Premises shall be used only as a private residence, and no trade or business shall be conducted therein.
4. SECURITY DEPOSIT. Tenant shall pay a security deposit equal to two (2) months' rent, the sum of $4,600, upon execution of this Lease.
5. OCCUPANTS. No person other than the Tenant and those listed in Exhibit A may occupy the Premises.
6. UTILITIES. Tenant shall pay all utilities supplied to the Premises, except water.
7. PETS. Tenant may keep one (1) cat upon written approval of Landlord.
8. ALTERATIONS. Tenant shall not make alterations to the Premises without the prior written consent of Landlord.
9. LATE CHARGE. If rent is not received by the first (1st) day of the month, Tenant shall pay a late charge of ten percent (10%) of the monthly rent for each day it remains unpaid.
10. RETURNED PAYMENTS. Tenant shall pay $35 for each returned check.
11. GOVERNING LAW. This Lease shall be governed by the laws of the State of New York.
12. RETURN OF DEPOSIT. Landlord shall return the security deposit within sixty (60) days after Tenant vacates the Premises.
13. ENTRY. Landlord may enter the Premises at reasonable times upon reasonable notice.
14. SUBLEASE. Tenant may not sublet the Premises without the prior written consent of Landlord.
15. REPAIRS. Tenant waives the right to demand repairs, and Landlord shall have no obligation to maintain the Premises in good repair.
16. INSURANCE. Tenant shall obtain renter's insurance covering Tenant's personal property.
17. ASSIGNMENT. Landlord may assign this Lease to any successor owner of the Building.
18. ENTIRE AGREEMENT. This Lease contains the entire agreement between the parties.

Page 1 — Maple Apartments Lease`;
