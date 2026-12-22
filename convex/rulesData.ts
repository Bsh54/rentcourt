/**
 * RentCourt — the New York tenant-law rulebook (hand-written, cited, verifiable).
 *
 * Five rules only — each one is a real prohibition in New York law.
 * Firecrawl refreshes the live text of every `sourceUrl` (see firecrawlLaw.ts);
 * when Firecrawl is not configured these definitions are still used as-is.
 */

export const CITY = "new-york";
export const CITY_LABEL = "New York";

export interface RuleSeed {
  city: string;
  key: string;
  category: string;
  title: string;
  requirement: string;
  citation: string;
  sourceUrl: string;
  limitText: string;
  active: boolean;
}

export const NY_RULES: RuleSeed[] = [
  {
    city: CITY,
    key: "ny_deposit_max",
    category: "deposit",
    title: "Security deposit ≤ 1 month's rent",
    requirement:
      "A landlord may not demand a security deposit greater than one month's rent.",
    citation: "NY GOL § 7-108(1-a) (HSTPA 2019)",
    sourceUrl: "https://www.nysenate.gov/legislation/laws/GOB/7-108",
    limitText: "max 1 month",
    active: true,
  },
  {
    city: CITY,
    key: "ny_deposit_return",
    category: "deposit",
    title: "Security deposit returned ≤ 14 days after move-out",
    requirement:
      "The deposit must be returned within fourteen days after the tenant vacates, with an itemized statement.",
    citation: "NY GOL § 7-108(1-a)",
    sourceUrl: "https://www.nysenate.gov/legislation/laws/GOB/7-108",
    limitText: "max 14 days",
    active: true,
  },
  {
    city: CITY,
    key: "ny_late_fee_max",
    category: "late_fee",
    title: "Late fee ≤ lesser of $50 or 5% of the rent",
    requirement:
      "A late fee may not exceed the lesser of fifty dollars or five percent of the monthly rent, and only after a grace period.",
    citation: "NY RPL § 238-a(2)",
    sourceUrl: "https://www.nysenate.gov/legislation/laws/RPP/238-A",
    limitText: "min($50, 5%)",
    active: true,
  },
  {
    city: CITY,
    key: "ny_habitability",
    category: "repairs",
    title: "Warranty of habitability cannot be waived",
    requirement:
      "The landlord's warranty of habitability cannot be waived by the tenant — a clause waiving the right to repairs is void.",
    citation: "NY RPL § 235-b",
    sourceUrl: "https://www.nysenate.gov/legislation/laws/RPP/235-B",
    limitText: "non-waivable",
    active: true,
  },
  {
    city: CITY,
    key: "ny_receipt",
    category: "fees",
    title: "Written receipt required for rent paid in cash",
    requirement:
      "A landlord must provide a written receipt when rent is paid in cash.",
    citation: "NY RPL § 238-a(1)",
    sourceUrl: "https://www.nysenate.gov/legislation/laws/RPP/238-A",
    limitText: "receipt required",
    active: true,
  },
];

/** Source labels shown next to each citation in the UI. */
export function sourceLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "source";
  }
}
