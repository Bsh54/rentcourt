/**
 * RentCourt — deterministic clause judge.
 *
 * Every detector maps a lease clause to a real New York statute or to the
 * NYC Housing Maintenance Code. 29 rules, all cited and linked to the
 * primary source. `judgeClauseAll` can return several findings for one
 * clause (e.g. a late-fee clause that breaks both the cap and the 5-day
 * grace period). `judgeClause` is kept for callers that want the first hit.
 *
 * This is the fallback engine; the Mastra/Rodium agent uses the same rulebook
 * and the same format (see mastraAgents.ts).
 */

import { sourceLabel } from "./rulesData";

export type Verdict = "violation" | "unclear" | "ok";
export type Severity = "low" | "medium" | "high";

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
  verdict: Verdict;
  severity: Severity;
  title: string;
  explanation: string;
  evidenceQuote: string;
  citation: string;
  sourceUrl: string;
  sourceLabel: string;
  estimatedValueCents: number;
  engine: "rules" | "mastra" | "statement";
}

/* ------------------------------------------------------------------ */
/* Law library — citations and primary-source links                    */
/* ------------------------------------------------------------------ */

const NY = "https://www.nysenate.gov/legislation/laws";
const HMC = "https://www.nyc.gov/assets/buildings/pdf/HousingMaintenanceCode.pdf";

export const LAW = {
  depositMax: { citation: "NY GOL § 7-108(1-a)(a)", sourceUrl: `${NY}/GOB/7-108` },
  advanceRent: { citation: "NY GOL § 7-108(1-a)(a)", sourceUrl: `${NY}/GOB/7-108` },
  depositReturn: { citation: "NY GOL § 7-108(1-a)(e)", sourceUrl: `${NY}/GOB/7-108` },
  depositWear: { citation: "NY GOL § 7-108(1-a)(b)", sourceUrl: `${NY}/GOB/7-108` },
  depositTrust: { citation: "NY GOL § 7-103", sourceUrl: `${NY}/GOB/7-103` },
  depositInterest: { citation: "NY GOL § 7-103(2-a)", sourceUrl: `${NY}/GOB/7-103` },
  lateFee: { citation: "NY RPL § 238-a(2)", sourceUrl: `${NY}/RPP/238-A` },
  returnedCheck: { citation: "NY RPL § 238-a(2-a); NY GOL § 5-328(3)", sourceUrl: `${NY}/RPP/238-A` },
  applicationFee: { citation: "NY RPL § 238-a(1)(a)-(b)", sourceUrl: `${NY}/RPP/238-A` },
  petFee: { citation: "NY RPL § 238-a(1)(a); NY GOL § 7-108(1-a)(a)", sourceUrl: `${NY}/RPP/238-A` },
  receipt: { citation: "NY RPL § 235-e", sourceUrl: `${NY}/RPP/235-E` },
  habitability: { citation: "NY RPL § 235-b", sourceUrl: `${NY}/RPP/235-B` },
  heat: { citation: "NYC Admin Code § 27-2029", sourceUrl: HMC },
  hotWater: { citation: "NYC Admin Code § 27-2031", sourceUrl: HMC },
  smokeCo: { citation: "NYC Admin Code § 27-2045", sourceUrl: HMC },
  windowGuards: { citation: "NYC Admin Code § 27-2043.1", sourceUrl: HMC },
  leadPaint: { citation: "NYC Admin Code § 27-2056.1", sourceUrl: HMC },
  entryAccess: { citation: "NYC Admin Code § 27-2008", sourceUrl: HMC },
  roommate: { citation: "NY RPL § 235-f", sourceUrl: `${NY}/RPP/235-F` },
  sublease: { citation: "NY RPL § 226-b", sourceUrl: `${NY}/RPP/226-B` },
  rentIncrease: { citation: "NY RPL § 226-c", sourceUrl: `${NY}/RPP/226-C` },
  eviction: { citation: "NY RPAPL § 711(2)", sourceUrl: `${NY}/RPA/711` },
  attorneyFees: { citation: "NY RPL § 234", sourceUrl: `${NY}/RPP/234` },
  mitigation: { citation: "NY RPL § 227-e", sourceUrl: `${NY}/RPP/227-E` },
  dvTermination: { citation: "NY RPL § 227-c", sourceUrl: `${NY}/RPP/227-C` },
  seniorTermination: { citation: "NY RPL § 227-a", sourceUrl: `${NY}/RPP/227-A` },
  sourceOfIncome: { citation: "NY Exec. Law § 296(2)(a)", sourceUrl: `${NY}/EXC/296` },
  familialStatus: { citation: "NY Exec. Law § 296(2)(a)", sourceUrl: `${NY}/EXC/296` },
} as const;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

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
  fifteen: 15,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  hundred: 100,
};

export function toNumber(s: string | undefined): number {
  if (!s) return NaN;
  const k = s.toLowerCase().trim();
  if (k in WORD_NUM) return WORD_NUM[k];
  const n = Number(k);
  return Number.isFinite(n) ? n : NaN;
}

function money(cents: number): string {
  return `$${Math.round(cents / 100).toLocaleString("en-US")}`;
}

export function categorize(text: string): string {
  const t = text.toLowerCase();
  if (/security deposit|deposit/.test(t)) return "deposit";
  if (/late\s*(charge|fee)/.test(t)) return "late_fee";
  if (/sublet|sublease/.test(t)) return "sublease";
  if (/occupan|reside|occup/.test(t)) return "occupancy";
  if (/repair|habitta|condition/.test(t)) return "repairs";
  if (/heat|hot water|smoke|carbon monoxide|window|lead/.test(t)) return "living_conditions";
  if (/enter|entry|access/.test(t)) return "entry";
  if (/notice|evict|terminat|renew|increase/.test(t)) return "notice";
  if (/pet|animal/.test(t)) return "pets";
  if (/utilit|electric|water|gas/.test(t)) return "utilities";
  if (/insurance/.test(t)) return "insurance";
  return "other";
}

/* ------------------------------------------------------------------ */
/* Clause splitting                                                    */
/* ------------------------------------------------------------------ */

export function splitClauses(raw: string): ClauseDraft[] {
  // Drop page-footer noise ("Page 1 of 9") that real PDFs scatter mid-clause.
  const text = raw
    .replace(/\r/g, "")
    .replace(/\n?\s*Page \d+ of \d+\s*\n?/gi, "\n");

  // A clause starts at a line-leading number, a dot or a paren, then its title.
  // Real leases write "1.THE PARTIES" (no space) as often as "1. Rent", so the
  // space after the separator is optional; the lookahead for a letter keeps us
  // off decimals and dollar amounts.
  const re = /(?:^|\n)[ \t]*(\d{1,2})[.)][ \t]*(?=[A-Za-z])/g;
  const starts: Array<{ idx: number; pos: number; bodyStart: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    starts.push({ idx: parseInt(m[1], 10), pos: m.index, bodyStart: m.index + m[0].length });
  }

  const out: ClauseDraft[] = [];
  for (let i = 0; i < starts.length; i++) {
    const from = starts[i].bodyStart;
    const to = i + 1 < starts.length ? starts[i + 1].pos : text.length;
    let body = text.slice(from, to);
    const stop = body.search(/\n\s*(SIGNATURE|IN WITNESS WHERE ?OF)/i);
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
/* Deterministic judge — all matching rules for one clause             */
/* ------------------------------------------------------------------ */

export function judgeClauseAll(clause: ClauseDraft, monthlyRentCents: number): FindingDraft[] {
  const t = clause.text;
  const low = t.toLowerCase();
  const rent = monthlyRentCents || 230000;
  const out: FindingDraft[] = [];

  const add = (
    ruleKey: string,
    severity: Severity,
    title: string,
    explanation: string,
    law: { citation: string; sourceUrl: string },
    value: number,
  ) => {
    out.push({
      clauseNumber: clause.idx,
      page: clause.page,
      ruleKey,
      verdict: "violation",
      severity,
      title,
      explanation,
      evidenceQuote: t,
      citation: law.citation,
      sourceUrl: law.sourceUrl,
      sourceLabel: sourceLabel(law.sourceUrl),
      estimatedValueCents: value,
      engine: "rules",
    });
  };

  const isDepositClause = /security\s+deposit/i.test(t) && !/return|refund|vacat/i.test(low);

  /* --- NY GOL § 7-108(1-a)(a): deposit ≤ 1 month --- */
  if (isDepositClause) {
    const m = t.match(/\b(one|two|three|four|five|six|\d{1,2})\b[^.]{0,25}?months?'?\s*(?:of\s+)?rent/i);
    const months = toNumber(m?.[1]);
    if (months > 1) {
      const excess = (months - 1) * rent;
      add(
        "ny_deposit_max",
        "high",
        `Security deposit is ${months} months, NY allows 1`,
        `New York caps the security deposit at one month's rent. You are being asked for ${months} months, that's ${money(excess)} you should not have to hand over.`,
        LAW.depositMax,
        excess,
      );
    } else {
      const dm = t.match(/security deposit[^.]{0,60}?\$\s*([\d,]+)/i);
      const amt = dm ? parseInt(dm[1].replace(/,/g, ""), 10) : NaN;
      if (amt * 100 > rent) {
        add(
          "ny_deposit_max",
          "high",
          `Security deposit is $${amt.toLocaleString("en-US")}, NY allows ${money(rent)}`,
          `New York caps the security deposit at one month's rent (${money(rent)} here). The lease asks for $${amt.toLocaleString("en-US")}.`,
          LAW.depositMax,
          amt * 100 - rent,
        );
      }
    }
  }

  /* --- NY GOL § 7-108(1-a)(a): advance rent counts in the same cap --- */
  if (/(advance\s+rent|rent\s+paid\s+in\s+advance|last\s+month'?s\s+rent|first\s+(and|&)\s+last|last\s+month)/i.test(low)) {
    const m = t.match(/\b(one|two|three|four|five|six|\d{1,2})\b[^.]{0,25}?months?'?/i);
    const months = toNumber(m?.[1]);
    if (months > 1 || isDepositClause) {
      const excess = months > 1 ? (months - 1) * rent : rent;
      add(
        "ny_advance_rent",
        "medium",
        "Advance rent is stacked on top of the deposit",
        "Since 2019 the security deposit and any rent paid in advance (first month, last month) share a single one-month cap. Both together cannot exceed one month's rent.",
        LAW.advanceRent,
        excess,
      );
    }
  }

  /* --- NY GOL § 7-108(1-a)(e): deposit returned ≤ 14 days --- */
  if (/deposit/i.test(t) && /return|refund/i.test(low) && /vacat|move.?out|move.?in|after/i.test(low)) {
    const m = t.match(/([a-zA-Z]+|\d+)(?:\s*\((\d+)\))?\s*days?/i);
    const days = toNumber(m?.[2] ?? m?.[1]);
    if (days > 14) {
      add(
        "ny_deposit_return",
        "medium",
        `Deposit returned ${days} days after move-out, NY says 14`,
        `New York requires the deposit back within 14 days after you move out, with an itemized statement. ${days} days is ${days - 14} days late.`,
        LAW.depositReturn,
        100000,
      );
    }
  }

  /* --- NY GOL § 7-108(1-a)(b): no deduction for wear and tear --- */
  if (
    /deposit/i.test(t) &&
    /wear\s+and\s+tear|ordinary\s+wear/i.test(low) &&
    /(deduct|retain|keep|withhold|charge|apply|use)/i.test(low) &&
    !/(beyond|other\s+than|except)/i.test(low)
  ) {
    add(
      "ny_deposit_wear_tear",
      "medium",
      "Deposit can be kept for ordinary wear and tear",
      "A landlord may only deduct unpaid rent, damage beyond normal wear and tear, unpaid utilities and moving or storage costs. Normal wear and tear (or damage by a prior tenant) cannot be charged to you.",
      LAW.depositWear,
      50000,
    );
  }

  /* --- NY GOL § 7-103: deposit held in trust, not commingled --- */
  if (/deposit/i.test(t) && /(commingl|personal\s+funds|own\s+funds|may\s+use\s+the\s+(security\s+)?deposit|not\s+held\s+in\s+trust)/i.test(low)) {
    add(
      "ny_deposit_trust",
      "medium",
      "Deposit may be mixed with the landlord's own money",
      "The security deposit stays the tenant's money. The landlord holds it in trust and must not commingle it; if it is in a bank, the landlord must tell you in writing where it is held.",
      LAW.depositTrust,
      50000,
    );
  }

  /* --- NY GOL § 7-103(2-a): deposit earns interest in 6+ unit buildings --- */
  if (/deposit/i.test(t) && /interest/i.test(low) && /(landlord|owner)[^.]{0,45}(keep|retain|receive|entitled)|no\s+interest|without\s+interest/i.test(t)) {
    add(
      "ny_deposit_interest",
      "low",
      "Landlord keeps the interest earned on the deposit",
      "In a building with six or more units the deposit must sit in an interest-bearing account. The landlord may keep only 1% a year as an admin fee; the rest belongs to the tenant.",
      LAW.depositInterest,
      10000,
    );
  }

  /* --- NY RPL § 238-a(2): late fee ≤ min($50, 5%) --- */
  if (/late\s*(charge|fee)/i.test(t)) {
    const m = t.match(/(\d{1,2}(?:\.\d+)?)\s*(?:%|percent)/i);
    const pct = m ? parseFloat(m[1]) : NaN;
    if (pct > 5) {
      const perDay = Math.round(((pct / 100) * rent) / 100);
      add(
        "ny_late_fee_max",
        "medium",
        `Late fee is ${pct}%, NY caps it at $50 or 5%`,
        `New York caps late fees at the lesser of $50 or 5% of the monthly rent. Here it is ${pct}%, $${perDay.toLocaleString("en-US")} on this lease.`,
        LAW.lateFee,
        20000,
      );
    } else {
      const fm = t.match(/late\s*(?:charge|fee)[^.]{0,80}?\$\s*([\d,]+)/i);
      const flat = fm ? parseInt(fm[1].replace(/,/g, ""), 10) : NaN;
      if (flat > 50) {
        add(
          "ny_late_fee_max",
          "medium",
          `Late fee is $${flat}, NY caps it at $50`,
          `New York caps late fees at the lesser of $50 or 5% of the monthly rent. This lease charges a flat $${flat}.`,
          LAW.lateFee,
          (flat - 50) * 100,
        );
      }
    }
  }

  /* --- NY RPL § 238-a(2): 5-day grace period --- */
  if (/late\s*(charge|fee)/i.test(t)) {
    const g = low.match(/(?:within|after|by)\s+(?:the\s+)?([a-z]+|\d{1,2})\s*(?:\(\s*([0-9a-z]+)\s*\))?\s*(?:day|days)/i);
    if (g) {
      const raw = g[2] ?? g[1];
      const n = /^\d/.test(raw) ? parseInt(raw, 10) : toNumber(raw);
      if (!Number.isNaN(n) && n < 5) {
        add(
          "ny_late_fee_grace",
          "medium",
          `Late fee kicks in after ${n} ${n === 1 ? "day" : "days"}, NY gives 5`,
          "A late fee may not be charged unless the rent is still unpaid five days after the due date. A late fee that starts on day one is early.",
          LAW.lateFee,
          20000,
        );
      }
    }
  }

  /* --- NY RPL § 238-a(2-a) / GOL § 5-328: returned check fee ≤ $20 --- */
  if (/returned\s+(check|payment|cheque)|dishonou?red|insufficient\s+funds|\bnsf\b/i.test(t)) {
    const am = t.match(/\$\s*([\d,]+)/);
    const fee = am ? parseInt(am[1].replace(/,/g, ""), 10) : NaN;
    if (fee > 20) {
      add(
        "ny_returned_check_fee",
        "medium",
        `Returned check fee is $${fee}, NY caps it at $20`,
        `New York caps a returned-check fee at $20 (or the actual cost to the landlord, if proven). $${fee} is $${fee - 20} over the cap.`,
        LAW.returnedCheck,
        (fee - 20) * 100,
      );
    }
  }

  /* --- NY RPL § 238-a(1): application / credit / background fee ≤ $20 --- */
  if (
    /(application|processing|screening|credit\s*(check|report)|background\s*(check)?)\s*(fee|charge)|(fee|charge)\s*for\s+(the\s+)?(application|credit|background)/i.test(t)
  ) {
    const am = t.match(/\$\s*([\d,]+)/);
    const fee = am ? parseInt(am[1].replace(/,/g, ""), 10) : NaN;
    if (fee > 20) {
      add(
        "ny_application_fee",
        "medium",
        `Application fee is $${fee}, NY caps it at $20`,
        "A landlord may only charge a background or credit check fee, capped at the actual cost or $20, whichever is less. Anything more, or any separate application fee, is over the cap.",
        LAW.applicationFee,
        (fee - 20) * 100,
      );
    }
  }

  /* --- NY RPL § 238-a(1)(a): pet deposit / fee counts toward the cap --- */
  if (/(pet|animal)\s*(deposit|fee|rent|charge)/i.test(t)) {
    const am = t.match(/\$\s*([\d,]+)/);
    const fee = am ? parseInt(am[1].replace(/,/g, ""), 10) : NaN;
    if (fee > 0) {
      add(
        "ny_pet_fee",
        "medium",
        `Pet deposit of $${fee} on top of the security deposit`,
        "At the start of the tenancy the only allowed charge is a background / credit check fee. A pet deposit or pet fee counts toward the one-month deposit cap and cannot be stacked on top.",
        LAW.petFee,
        fee * 100,
      );
    }
  }

  /* --- NY RPL § 235-e: written receipt for cash rent --- */
  if (
    /\breceipt\b/i.test(t) &&
    /rent/i.test(low) &&
    /(waiv|not\s+required|need\s+not|no\s+(obligation|requirement)|shall\s+not\s+be\s+(required|obligated))/i.test(low)
  ) {
    add(
      "ny_receipt",
      "low",
      "Landlord need not give a receipt for cash rent",
      "When rent is paid in cash (or by anything other than a personal check), the landlord must immediately give a written receipt with the date, amount, premises, period, signature and title.",
      LAW.receipt,
      5000,
    );
  }

  /* --- NY RPL § 235-b: warranty of habitability cannot be waived --- */
  if (/waiv/i.test(t) && /repair|habitability|condition/i.test(low)) {
    add(
      "ny_habitability",
      "high",
      "Tenant waives the right to repairs",
      "New York's warranty of habitability cannot be waived by the tenant. A lease clause that gives up the right to repairs is void.",
      LAW.habitability,
      120000,
    );
  }

  /* --- NYC Admin Code § 27-2029: heat Oct 1–May 31 --- */
  if (/\bheat\b/i.test(t)) {
    const noHeat =
      /(landlord|owner)[^.]{0,80}(not\s+(be\s+)?(required|obligated|obligation)|no\s+obligation|may\s+(shut|turn)\s+off|may\s+discontinue)/i.test(t);
    const discretion =
      /heat[^.]{0,60}(at\s+(the\s+)?(sole\s+)?discretion|if\s+available|as\s+(needed|available)|not\s+guaranteed|from\s+time\s+to\s+time)/i.test(t);
    const shortSeason =
      /(nov(ember)?\.?\s*1[^.]{0,30}(apr(il)?\.?\s*30))|heat[^.]{0,60}(november|nov)\b[^.]{0,30}(april|apr)\b/i.test(t);
    if (noHeat || discretion || shortSeason) {
      add(
        "ny_heat",
        "medium",
        "Landlord can skip heat or shorten the heat season",
        "New York City requires heat from October 1 through May 31: at least 68°F from 6 am to 10 pm and at least 62°F overnight. The lease cannot make heat optional or run a shorter season.",
        LAW.heat,
        30000,
      );
    }
  }

  /* --- NYC Admin Code § 27-2031: hot water every day --- */
  if (
    /hot\s+water/i.test(t) &&
    /(shut|discontinu|turn(ed)?\s+off|not\s+(required|guaranteed)|discretion|only[^.]{0,20}(hours?|am|pm))/i.test(low)
  ) {
    add(
      "ny_hot_water",
      "medium",
      "Hot water can be shut off or limited",
      "Every bath, shower, washbasin and sink must have hot water at 120°F from 6 am to midnight, every day. The lease cannot turn it off or limit the hours.",
      LAW.hotWater,
      15000,
    );
  }

  /* --- NYC Admin Code § 27-2045: smoke / CO / gas detectors --- */
  if (
    /(smoke|carbon\s+monoxide|natural\s+gas)[^.]{0,40}(detector|alarm|device)|smoke[^.]{0,20}carbon\s+monoxide/i.test(t) &&
    (/tenant[^.]{0,50}(provide|install|maintain|responsible|supply)/i.test(t) ||
      /(landlord|owner)[^.]{0,50}(not\s+(be\s+)?(required|obligated|responsible)|no\s+(obligation|responsibility))/i.test(t))
  ) {
    add(
      "ny_smoke_co",
      "medium",
      "Tenant has to provide the smoke and CO detectors",
      "The owner must provide, install and keep working smoke detectors, carbon monoxide detectors and natural gas detectors. A lease cannot shift that duty to the tenant.",
      LAW.smokeCo,
      5000,
    );
  }

  /* --- NYC Admin Code § 27-2043.1: window guards --- */
  if (
    /window\s*guards?/i.test(t) &&
    /(not\s+(required|provided)|tenant[^.]{0,30}(install|provide|maintain)|waiv)/i.test(low)
  ) {
    add(
      "ny_window_guards",
      "medium",
      "Window guards are waived or left to the tenant",
      "The owner must install and maintain window guards in every apartment where a child 10 or younger lives. A lease clause waiving them is void.",
      LAW.windowGuards,
      10000,
    );
  }

  /* --- NYC Admin Code § 27-2056.1: lead-based paint --- */
  if (
    /lead[-\s]?(based\s+)?paint|lead\s*(hazard|disclosure|poisoning)/i.test(t) &&
    /(not\s+(required|provided)|tenant[^.]{0,30}(responsible|remediate)|waiv|disclaim|\bas\s+is\b)/i.test(low)
  ) {
    add(
      "ny_lead_paint",
      "medium",
      "Lead-paint hazard duty is waived or put on the tenant",
      "In a pre-1978 building, if a child under six lives in the apartment, the owner must inspect for lead-based paint hazards, fix them and give the tenant the lead disclosure.",
      LAW.leadPaint,
      25000,
    );
  }

  /* --- NYC Admin Code § 27-2008: entry at a reasonable time and manner --- */
  if (
    /(landlord|owner|agent|lessor)[^.]{0,60}(enter|entry|access)/i.test(t) &&
    /(at\s+any\s+time|any\s+time|at\s+all\s+times|without\s+(prior\s+)?notice|with\s+or\s+without\s+notice|no\s+notice|sole\s+discretion|regardless\s+of\s+notice)/i.test(low)
  ) {
    add(
      "ny_entry_access",
      "medium",
      "Landlord may enter at any time, without notice",
      "The owner's right of entry may only be exercised at a reasonable time and in a reasonable manner. A clause that allows entry at any time, without notice, is overbroad.",
      LAW.entryAccess,
      5000,
    );
  }

  /* --- NY RPL § 235-f: right to a roommate --- */
  const restrictsOccupancy =
    /(no\s+(other\s+)?person|no\s+one\s+other|only\s+the\s+tenant|sole\s+occupant|single\s+occupant|no\s+other\s+occupants?)/i.test(t) ||
    /only\s+those\s+(listed|named)\s+(in|on)/i.test(t);
  if (
    restrictsOccupancy &&
    /(occup|reside|live)/i.test(low) &&
    !/(additional\s+occupant|one\s+other\s+person|roommate)/i.test(low) &&
    // A clause that already allows occupants, or a lawful guest/visitor time
    // limit, is compliant, not a § 235-f violation.
    !/any\s+occupant|occupant\(s\)|additional\s+occupant/i.test(low) &&
    !/\bguest/i.test(low)
  ) {
    add(
      "ny_roommate",
      "medium",
      "Occupancy is restricted to the names on the lease",
      "A lease cannot limit occupancy to the tenant and immediate family only. A tenant living there as their primary residence may have one additional occupant and their dependent children.",
      LAW.roommate,
      50000,
    );
  }

  /* --- NY RPL § 226-b: sublet consent cannot be unreasonably withheld --- */
  if (
    /sublet|sublease|subletting/i.test(t) &&
    /(may\s+not|shall\s+not|cannot|not\s+permitted|no\s+sublet|prohibited|consent\s+(may|can)\s+be\s+withheld)/i.test(low) &&
    !/without\s+[^.]{0,30}consent/i.test(low)
  ) {
    add(
      "ny_sublease",
      "medium",
      "Sublet is banned, or consent can be withheld at will",
      "In a building with four or more units a tenant may sublet with the landlord's written consent, which cannot be unreasonably withheld. An outright ban (or arbitrary veto) is void.",
      LAW.sublease,
      50000,
    );
  }

  /* --- NY RPL § 226-c: 30/60/90-day notice for rent increase / non-renewal --- */
  if (/\brent\b/i.test(t) && /(increase|increased|raise|raised)/i.test(low) && /(notice|days?)/i.test(low)) {
    const dm = t.match(/([a-z]+|\d{1,2})(?:\s*\((\d+)\))?\s*days?/i);
    const days = toNumber(dm?.[2] ?? dm?.[1]);
    if (!Number.isNaN(days) && days > 0 && days < 30) {
      add(
        "ny_rent_increase_notice",
        "medium",
        `Rent increase notice is only ${days} days, NY requires 30 to 90`,
        "A rent increase of 5% or more (or a refusal to renew) needs written notice 30 days in advance for tenancies under 1 year, 60 days for 1 to 2 years and 90 days for 2 years or more.",
        LAW.rentIncrease,
        10000,
      );
    }
  } else if (
    /\brent\b/i.test(t) &&
    /(may|shall|will)[^.]{0,30}(increase|raise)[^.]{0,30}(at\s+any\s+time|from\s+time\s+to\s+time|at\s+will|without\s+notice)/i.test(t)
  ) {
    add(
      "ny_rent_increase_notice",
      "medium",
      "Rent can be raised at any time, without notice",
      "A rent increase of 5% or more (or a refusal to renew) needs 30, 60 or 90 days' written notice depending on how long you have lived there.",
      LAW.rentIncrease,
      10000,
    );
  }

  /* --- NY RPAPL § 711(2): 14-day rent demand before eviction --- */
  // An abandonment clause (tenant absent N days) is not an eviction notice;
  // do not read its day count as a short rent demand.
  if (
    /(evict|eviction|summary\s+proceeding|remove\s+the\s+tenant)/i.test(t) &&
    !/abandon/i.test(t)
  ) {
    const dm = t.match(/([a-z]+|\d{1,2})(?:\s*\((\d+)\))?\s*days?/i);
    const days = toNumber(dm?.[2] ?? dm?.[1]);
    if (!Number.isNaN(days) && days < 14) {
      add(
        "ny_eviction_notice",
        "medium",
        `Eviction after only ${days} ${days === 1 ? "day" : "days"}, NY gives 14`,
        "Before suing to evict for unpaid rent the landlord must serve a written rent demand giving at least 14 days to pay or vacate. A shorter notice is premature.",
        LAW.eviction,
        20000,
      );
    } else if (/without\s+(any\s+)?notice|immediately/i.test(low)) {
      add(
        "ny_eviction_notice",
        "medium",
        "Eviction with no notice",
        "Before suing to evict for unpaid rent the landlord must serve a written rent demand giving at least 14 days to pay or vacate. A lease cannot allow an immediate eviction.",
        LAW.eviction,
        20000,
      );
    }
  }

  /* --- NY RPL § 234: attorney-fee clause is reciprocal --- */
  if (
    /(attorney'?s?|legal|collection)\s*(fees?|costs?)/i.test(t) &&
    /(tenant\s+(shall|will|agrees?|is)\s+(pay|liable|responsible)|landlord\s+may\s+recover|tenant\s+pays?)/i.test(t) &&
    !/(prevailing\s+party|either\s+party|tenant\s+(may|shall)\s+(also\s+)?recover|reciprocal)/i.test(low)
  ) {
    add(
      "ny_attorney_fees",
      "low",
      "Attorney's fees are a one-way clause",
      "By law the clause runs both ways: if the landlord can recover attorney's fees under the lease, the tenant can recover theirs too, on the same terms. A one-way clause is made reciprocal.",
      LAW.attorneyFees,
      15000,
    );
  }

  /* --- NY RPL § 227-e: landlord must try to re-rent --- */
  if (
    (/(remaining|balance|rest)\s+(of\s+)?(the\s+)?(term|lease)|rest\s+of\s+the\s+(term|lease)|entire\s+(remaining\s+)?(term|lease)/i.test(low) &&
      /(tenant|lessee)[^.]{0,50}(liable|pay|owes?|shall\s+(pay|continue))/i.test(t)) ||
    /(landlord|lessor)[^.]{0,50}(need\s+not|shall\s+not|not\s+be\s+required\s+to|no\s+duty\s+to)[^.]{0,20}(mitigate|re-?let|re-?rent|re-?lease)/i.test(t)
  ) {
    add(
      "ny_mitigation",
      "medium",
      "Tenant owes the rest of the term even after leaving",
      "If the tenant moves out early, the landlord must make a good-faith effort to re-rent the apartment. A clause that keeps the tenant on the hook for the whole term regardless is void.",
      LAW.mitigation,
      100000,
    );
  }

  /* --- NY RPL § 227-c: domestic-violence termination --- */
  if (
    /domestic\s+violence/i.test(t) &&
    /(may\s+not|shall\s+not|cannot|no\s+right|waiv|does\s+not\s+apply|not\s+permitted)/i.test(low)
  ) {
    add(
      "ny_dv_termination",
      "low",
      "Domestic-violence termination right is waived",
      "A tenant or household member who is a victim of domestic violence may terminate the lease on 30 days' written notice without penalty. A lease cannot take that right away.",
      LAW.dvTermination,
      10000,
    );
  }

  /* --- NY RPL § 227-a: 62+ / disabled termination --- */
  if (
    /(senior\s+citizen|sixty-two|62\s*(years|or\s+older|and\s+older)|sixty-five|65\s*(years|or\s+older|and\s+older)|elderly|disability)/i.test(t) &&
    /(may\s+not|shall\s+not|cannot|no\s+right|waiv|not\s+permitted)/i.test(low)
  ) {
    add(
      "ny_senior_termination",
      "low",
      "62+ / disabled termination right is waived",
      "A tenant aged 62 or older, or a person with a disability, may terminate the lease with 30 days' written notice when moving to a care facility, senior housing or a family member's home.",
      LAW.seniorTermination,
      10000,
    );
  }

  /* --- NY Exec. Law § 296(2)(a): source of income --- */
  if (
    /(section\s*8|housing\s+(choice\s+)?voucher|\bvouchers?\b)/i.test(t) &&
    /(not\s+(accepted|allowed|permitted)|no\s+vouchers?|does\s+not\s+accept|prohibited|excluded|will\s+not\s+be\s+accepted)/i.test(low)
  ) {
    add(
      "ny_source_of_income",
      "high",
      "Housing vouchers are not accepted",
      "A landlord may not refuse or restrict a tenant because of lawful source of income, including Section 8 vouchers, and may not impose extra conditions on voucher holders.",
      LAW.sourceOfIncome,
      50000,
    );
  }

  /* --- NY Exec. Law § 296(2)(a): familial status --- */
  if (
    /(no\s+(children|kids|minors)|children\s+(are\s+)?not\s+(allowed|permitted)|adults\s+only|no\s+families|families\s+with\s+children\s+not|no\s+children\s+allowed)/i.test(t) &&
    // Not the NYC window-guard notice ("NO CHILDREN 10 YEARS OF AGE ... LIVE
    // IN MY APARTMENT"), which is a lawful occupancy checkbox, not a ban.
    !/window\s*guard|years?\s+of\s+age/i.test(t)
  ) {
    add(
      "ny_familial_status",
      "high",
      "No children allowed",
      "A landlord may not refuse or restrict a tenant because they have children (familial status). 'Adults only' and 'no children' clauses are discrimination.",
      LAW.familialStatus,
      50000,
    );
  }

  return out;
}

/** First match only — kept for callers that want a single finding per clause. */
export function judgeClause(clause: ClauseDraft, monthlyRentCents: number): FindingDraft | null {
  return judgeClauseAll(clause, monthlyRentCents)[0] ?? null;
}

/* ------------------------------------------------------------------ */
/* Tenant statement judge — what the tenant reported, mapped to NY law */
/* ------------------------------------------------------------------ */

/**
 * The tenant's own words (a transcribed voice note) describe things that
 * happen in real life, not clauses in the lease: no heat, a deposit never
 * returned, a landlord who lets himself in. Each reported issue is mapped to
 * the New York right it implicates, with the real statute cited. Nothing is
 * invented: an issue only becomes a finding when its keywords clearly match a
 * protected right, and every finding is flagged `engine: "statement"` so the
 * report shows it under "What you told us", separate from the lease clauses.
 */
export function judgeStatement(statement: string, _monthlyRentCents?: number): FindingDraft[] {
  const text = (statement ?? "").trim();
  if (text.length < 8) return [];
  const low = text.toLowerCase();
  const out: FindingDraft[] = [];
  const seen = new Set<string>();

  const add = (
    ruleKey: string,
    severity: Severity,
    title: string,
    explanation: string,
    law: { citation: string; sourceUrl: string },
    value: number,
  ) => {
    if (seen.has(ruleKey)) return;
    seen.add(ruleKey);
    out.push({
      clauseNumber: 0,
      page: 0,
      ruleKey,
      verdict: "violation",
      severity,
      title,
      explanation,
      evidenceQuote: text.length > 300 ? text.slice(0, 300) + "…" : text,
      citation: law.citation,
      sourceUrl: law.sourceUrl,
      sourceLabel: sourceLabel(law.sourceUrl),
      estimatedValueCents: value,
      engine: "statement",
    });
  };

  const has = (re: RegExp) => re.test(low);

  if (has(/\b(no|without|lack of|never|cut off|cut the|shut off|not? working|broken)\b[^.]{0,30}\bheat/)
    || has(/\bheat(ing)?\b[^.]{0,30}(not working|broken|off|never|cold|freezing)/)
    || has(/\b(freezing|too cold|no warmth)\b/)) {
    add("ny_heat", "high",
      "You reported no heat",
      "New York City requires heat from October 1 through May 31: at least 68°F by day and 62°F overnight. A landlord who fails to provide it is in violation and you can file an HPD complaint.",
      LAW.heat, 30000);
  }

  if (has(/\bno hot water|without hot water|hot water (is )?(off|out|not working|never)/)) {
    add("ny_hot_water", "high",
      "You reported no hot water",
      "Hot water at 120°F must be available from 6 am to midnight every day. Losing it is a violation of the housing maintenance code.",
      LAW.hotWater, 15000);
  }

  if (has(/deposit/) && has(/(kept|keep|never (got|returned|gave)|didn'?t (return|give back)|won'?t return|haven'?t (gotten|received)|not returned|still (have|has) my deposit)/)) {
    add("ny_deposit_return", "high",
      "You reported your deposit was not returned",
      "New York requires the security deposit back within 14 days of move-out, with an itemized statement of any deduction. Past that, the landlord may forfeit the right to keep any of it.",
      LAW.depositReturn, 100000);
  }

  if (has(/(mold|leak|leaking|broken|not fixed|won'?t fix|refuses? to (fix|repair)|no repairs?|disrepair|infestation|roaches|rats|mice|pests|ceiling|plumbing)/)) {
    add("ny_habitability", "high",
      "You reported unaddressed repairs",
      "The warranty of habitability guarantees a safe, livable home. Conditions like leaks, mold or pests that the landlord will not fix are a breach, and the warranty cannot be waived.",
      LAW.habitability, 120000);
  }

  if (has(/(enters?|entered|comes? in|came in|lets? (him|her|them)self in|walks? in|walked in|without (any |prior |my )?(notice|permission|warning)|no notice|unannounced|barges? in|changed the locks|locked me out)/)) {
    add("ny_entry_access", "medium",
      "You reported the landlord entering without notice",
      "A landlord may only enter at a reasonable time and in a reasonable manner, with notice except in an emergency. Entering at will, or locking a tenant out, is not allowed.",
      LAW.entryAccess, 5000);
  }

  if (has(/(smoke|carbon monoxide|co)\b[^.]{0,20}(detector|alarm)/) && has(/(no|without|missing|broken|not working)/)) {
    add("ny_smoke_co", "medium",
      "You reported a missing smoke / CO detector",
      "The owner must provide and maintain working smoke and carbon monoxide detectors. A missing or dead detector is a violation.",
      LAW.smokeCo, 5000);
  }

  if (has(/lead (paint|based)|lead hazard|lead poisoning/)) {
    add("ny_lead_paint", "high",
      "You reported a possible lead-paint hazard",
      "In a pre-1978 building with a child under six, the owner must inspect for and fix lead-based paint hazards and give you the lead disclosure.",
      LAW.leadPaint, 25000);
  }

  if (has(/(raised|increased|increase|hiked|went up)[^.]{0,20}rent|rent[^.]{0,20}(raised|increased|went up|hike)/) && has(/(no notice|without notice|suddenly|overnight|no warning)/)) {
    add("ny_rent_increase_notice", "medium",
      "You reported a rent increase without proper notice",
      "A rent increase of 5% or more needs 30, 60 or 90 days written notice depending on how long you have lived there. A sudden increase skips that protection.",
      LAW.rentIncrease, 10000);
  }

  if (has(/(locked me out|changed the locks|threw me out|evict(ed|ing)?|kicked me out|shut off (my )?(power|electric|water|gas)|utilities (off|cut))/)) {
    add("ny_eviction_notice", "high",
      "You reported a lockout or self-help eviction",
      "A landlord cannot evict by changing the locks, removing your things or shutting off utilities. Eviction only happens through a court process after a 14-day written demand.",
      LAW.eviction, 20000);
  }

  if (has(/(roommate|partner|girlfriend|boyfriend|another person)[^.]{0,30}(not allowed|can'?t|won'?t let|refus)/)) {
    add("ny_roommate", "medium",
      "You reported being denied a roommate",
      "A tenant who lives in the apartment as their primary residence may have one additional occupant plus their dependent children. A blanket refusal is not lawful.",
      LAW.roommate, 50000);
  }

  return out;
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
  reportedIssues?: Array<{
    title: string;
    citation: string;
    explanation: string;
  }>;
}): { subject: string; body: string } {
  const lines = args.findings.map((f, i) => {
    return `${i + 1}. Clause ${f.clauseNumber}: ${f.title}. ${f.explanation} (${f.citation})`;
  });
  const reported = args.reportedIssues ?? [];
  const reportedLines = reported.map((r, i) => {
    return `${i + 1}. ${r.title}. ${r.explanation} (${r.citation})`;
  });

  const subject = `Lease at ${args.buildingName}: ${args.findings.length} clauses that violate New York law`;
  const body = [
    `Dear ${args.landlordName},`,
    "",
    `I am writing regarding the residential lease for ${args.buildingName}.`,
    "",
    "After reviewing the lease against New York State law, I have identified the following clauses that violate tenant protections:",
    "",
    ...lines,
    ...(reportedLines.length
      ? [
          "",
          "In addition, I am raising the following conditions I have experienced, which New York law also addresses:",
          "",
          ...reportedLines,
        ]
      : []),
    "",
    "Please confirm in writing that these clauses will be amended and the conditions above addressed.",
    "",
    "Sincerely,",
    args.tenantName,
  ].join("\n");
  return { subject, body };
}

/* ------------------------------------------------------------------ */
/* Sample lease text (18 numbered clauses, 7 traps)                    */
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
