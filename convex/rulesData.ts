/**
 * RentCourt — the New York tenant-law rulebook (hand-written, cited, verifiable).
 *
 * 29 rules, each one a real prohibition or mandatory protection in New York
 * State law or the NYC Housing Maintenance Code. Firecrawl refreshes the live
 * text of every `sourceUrl` (see firecrawlLaw.ts); when Firecrawl is not
 * configured these definitions are still used as-is.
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

const NY = "https://www.nysenate.gov/legislation/laws";
const HMC = "https://www.nyc.gov/assets/buildings/pdf/HousingMaintenanceCode.pdf";

export const NY_RULES: RuleSeed[] = [
  /* ---------------- deposit ---------------- */
  {
    city: CITY,
    key: "ny_deposit_max",
    category: "deposit",
    title: "Security deposit ≤ 1 month's rent",
    requirement:
      "A landlord may not demand a deposit or advance greater than one month's rent. Advance rent, pet, key and other deposits all count toward that one-month cap.",
    citation: "NY GOL § 7-108(1-a)(a) (HSTPA 2019)",
    sourceUrl: `${NY}/GOB/7-108`,
    limitText: "max 1 month",
    active: true,
  },
  {
    city: CITY,
    key: "ny_advance_rent",
    category: "deposit",
    title: "Advance rent counts toward the 1-month cap",
    requirement:
      "First month, last month and any other rent paid in advance count inside the same one-month cap as the security deposit.",
    citation: "NY GOL § 7-108(1-a)(a)",
    sourceUrl: `${NY}/GOB/7-108`,
    limitText: "1 month total",
    active: true,
  },
  {
    city: CITY,
    key: "ny_deposit_return",
    category: "deposit",
    title: "Security deposit returned ≤ 14 days after move-out",
    requirement:
      "The deposit must be returned within fourteen days after the tenant vacates, with an itemized statement of any deduction.",
    citation: "NY GOL § 7-108(1-a)(e)",
    sourceUrl: `${NY}/GOB/7-108`,
    limitText: "max 14 days",
    active: true,
  },
  {
    city: CITY,
    key: "ny_deposit_wear_tear",
    category: "deposit",
    title: "Deposit cannot be kept for ordinary wear and tear",
    requirement:
      "A landlord may only deduct unpaid rent, damage beyond normal wear and tear, unpaid utility charges and moving or storage costs. Ordinary wear and tear, or damage done by a prior tenant, cannot be charged to the deposit.",
    citation: "NY GOL § 7-108(1-a)(b)",
    sourceUrl: `${NY}/GOB/7-108`,
    limitText: "no wear-and-tear deductions",
    active: true,
  },
  {
    city: CITY,
    key: "ny_deposit_trust",
    category: "deposit",
    title: "Deposit stays tenant money, held in trust (no commingling)",
    requirement:
      "The deposit remains the tenant's money, held in trust and not mingled with the landlord's own funds. When put in a bank, the landlord must tell the tenant in writing where it is held.",
    citation: "NY GOL § 7-103",
    sourceUrl: `${NY}/GOB/7-103`,
    limitText: "held in trust",
    active: true,
  },
  {
    city: CITY,
    key: "ny_deposit_interest",
    category: "deposit",
    title: "Deposit earns interest in buildings with 6+ units",
    requirement:
      "In a building with six or more dwelling units the deposit must sit in an interest-bearing account. The landlord may keep only 1% per year as an admin fee; the rest of the interest belongs to the tenant.",
    citation: "NY GOL § 7-103(2-a)",
    sourceUrl: `${NY}/GOB/7-103`,
    limitText: "interest-bearing",
    active: true,
  },

  /* ---------------- fees & late charges ---------------- */
  {
    city: CITY,
    key: "ny_late_fee_max",
    category: "late_fee",
    title: "Late fee ≤ lesser of $50 or 5% of the rent",
    requirement:
      "A late fee may not exceed the lesser of fifty dollars or five percent of the monthly rent.",
    citation: "NY RPL § 238-a(2)",
    sourceUrl: `${NY}/RPP/238-A`,
    limitText: "min($50, 5%)",
    active: true,
  },
  {
    city: CITY,
    key: "ny_late_fee_grace",
    category: "late_fee",
    title: "No late fee until rent is 5 days late",
    requirement:
      "A late fee may not be charged unless the rent is unpaid five days after the date it was due. A lease that charges a late fee on day one is early.",
    citation: "NY RPL § 238-a(2)",
    sourceUrl: `${NY}/RPP/238-A`,
    limitText: "5-day grace",
    active: true,
  },
  {
    city: CITY,
    key: "ny_returned_check_fee",
    category: "fees",
    title: "Returned check fee ≤ $20 (unless actual cost is shown)",
    requirement:
      "For a residential lease, a returned-check fee is capped at $20, or the actual cost to the landlord if shown and greater. A flat $35 fee is over the cap.",
    citation: "NY RPL § 238-a(2-a); NY GOL § 5-328(3)",
    sourceUrl: `${NY}/RPP/238-A`,
    limitText: "max $20",
    active: true,
  },
  {
    city: CITY,
    key: "ny_application_fee",
    category: "fees",
    title: "Application fee ≤ $20, and only for background / credit checks",
    requirement:
      "A landlord may not demand an application or processing fee. The only payment allowed before the tenancy is a background or credit check fee capped at the actual cost or $20, whichever is less (and it is waived if the tenant brings a recent report).",
    citation: "NY RPL § 238-a(1)(a)-(b)",
    sourceUrl: `${NY}/RPP/238-A`,
    limitText: "max $20",
    active: true,
  },
  {
    city: CITY,
    key: "ny_pet_fee",
    category: "fees",
    title: "No separate pet fee on top of the one-month deposit cap",
    requirement:
      "Any payment, fee or charge demanded at the start of the tenancy other than a background / credit check fee is barred. A pet deposit or pet fee counts toward the one-month deposit cap.",
    citation: "NY RPL § 238-a(1)(a); NY GOL § 7-108(1-a)(a)",
    sourceUrl: `${NY}/RPP/238-A`,
    limitText: "no separate fee",
    active: true,
  },
  {
    city: CITY,
    key: "ny_receipt",
    category: "fees",
    title: "Written receipt required for cash rent",
    requirement:
      "When rent is paid in cash (or by anything other than a personal check), the landlord must immediately give a written receipt: date, amount, premises, period covered, signature and title.",
    citation: "NY RPL § 235-e",
    sourceUrl: `${NY}/RPP/235-E`,
    limitText: "receipt required",
    active: true,
  },

  /* ---------------- habitability, repairs & living conditions ---------------- */
  {
    city: CITY,
    key: "ny_habitability",
    category: "repairs",
    title: "Warranty of habitability cannot be waived",
    requirement:
      "The landlord's warranty of habitability cannot be waived by the tenant: a clause waiving the right to repairs is void.",
    citation: "NY RPL § 235-b",
    sourceUrl: `${NY}/RPP/235-B`,
    limitText: "non-waivable",
    active: true,
  },
  {
    city: CITY,
    key: "ny_heat",
    category: "living_conditions",
    title: "Heat from Oct 1 to May 31 (≥68°F day, ≥62°F night)",
    requirement:
      "From October 1 through May 31 the owner must keep heat at 68°F from 6 am to 10 pm and at least 62°F overnight. The lease cannot shorten the heat season or make heat optional.",
    citation: "NYC Admin Code § 27-2029",
    sourceUrl: HMC,
    limitText: "Oct 1–May 31",
    active: true,
  },
  {
    city: CITY,
    key: "ny_hot_water",
    category: "living_conditions",
    title: "Hot water every day (6 am to midnight, ≥120°F)",
    requirement:
      "Every bath, shower, washbasin and sink must have hot water at 120°F from 6 am to midnight, every day. The lease cannot switch hot water off or limit the hours.",
    citation: "NYC Admin Code § 27-2031",
    sourceUrl: HMC,
    limitText: "6 am–midnight, 120°F",
    active: true,
  },
  {
    city: CITY,
    key: "ny_smoke_co",
    category: "safety",
    title: "Owner installs and maintains smoke, CO and gas detectors",
    requirement:
      "The owner must provide, install and keep working smoke detecting devices, carbon monoxide detectors and natural gas detectors. A lease cannot dump that duty on the tenant.",
    citation: "NYC Admin Code § 27-2045",
    sourceUrl: HMC,
    limitText: "owner-provided",
    active: true,
  },
  {
    city: CITY,
    key: "ny_window_guards",
    category: "safety",
    title: "Window guards when a child 10 or under lives there",
    requirement:
      "The owner must install and maintain window guards in every apartment where a child 10 years old or younger resides. A lease cannot waive them.",
    citation: "NYC Admin Code § 27-2043.1",
    sourceUrl: HMC,
    limitText: "required",
    active: true,
  },
  {
    city: CITY,
    key: "ny_lead_paint",
    category: "safety",
    title: "Lead-based paint hazard disclosure and remediation",
    requirement:
      "In a pre-1978 building, if a child under six lives in the apartment, the owner must inspect for lead-based paint hazards, fix them and give the tenant the lead disclosure.",
    citation: "NYC Admin Code § 27-2056.1 (Article 14)",
    sourceUrl: HMC,
    limitText: "must disclose",
    active: true,
  },
  {
    city: CITY,
    key: "ny_entry_access",
    category: "entry",
    title: "Landlord may enter only at a reasonable time, in a reasonable manner",
    requirement:
      "The owner's right of entry for repairs or inspections may only be exercised at a reasonable time and in a reasonable manner. A clause demanding entry at any time, without notice, is overbroad.",
    citation: "NYC Admin Code § 27-2008",
    sourceUrl: HMC,
    limitText: "reasonable notice",
    active: true,
  },

  /* ---------------- occupancy ---------------- */
  {
    city: CITY,
    key: "ny_roommate",
    category: "occupancy",
    title: "Tenant may bring a roommate",
    requirement:
      "A lease cannot limit occupancy to the tenant and immediate family only. A tenant who lives in the apartment as their primary residence may have one additional occupant and their dependent children.",
    citation: "NY RPL § 235-f",
    sourceUrl: `${NY}/RPP/235-F`,
    limitText: "1 extra occupant",
    active: true,
  },
  {
    city: CITY,
    key: "ny_sublease",
    category: "sublease",
    title: "Sublet consent cannot be unreasonably withheld",
    requirement:
      "In a building with four or more units, a tenant has the right to sublet or assign with the landlord's written consent, which cannot be unreasonably withheld. An outright sublet ban is void.",
    citation: "NY RPL § 226-b",
    sourceUrl: `${NY}/RPP/226-B`,
    limitText: "consent not unreasonably withheld",
    active: true,
  },

  /* ---------------- notices, eviction & termination ---------------- */
  {
    city: CITY,
    key: "ny_rent_increase_notice",
    category: "notice",
    title: "30 / 60 / 90-day written notice before a rent increase or non-renewal",
    requirement:
      "A landlord offering a renewal with a rent increase of 5% or more, or refusing to renew, must give written notice 30 days (tenancy under 1 year), 60 days (1 to 2 years) or 90 days (2 years or more) in advance.",
    citation: "NY RPL § 226-c",
    sourceUrl: `${NY}/RPP/226-C`,
    limitText: "30/60/90 days",
    active: true,
  },
  {
    city: CITY,
    key: "ny_eviction_notice",
    category: "eviction",
    title: "14-day written rent demand before eviction",
    requirement:
      "Before suing to evict for unpaid rent, the landlord must serve a written demand giving at least 14 days to pay or vacate. A lease cannot allow an immediate eviction without notice.",
    citation: "NY RPAPL § 711(2)",
    sourceUrl: `${NY}/RPA/711`,
    limitText: "14 days",
    active: true,
  },
  {
    city: CITY,
    key: "ny_attorney_fees",
    category: "lease_terms",
    title: "Attorney-fee clause runs both ways",
    requirement:
      "If the lease lets the landlord recover attorney's fees, the tenant can recover theirs too, on the same terms. A one-way attorney-fee clause is made reciprocal by law.",
    citation: "NY RPL § 234",
    sourceUrl: `${NY}/RPP/234`,
    limitText: "reciprocal",
    active: true,
  },
  {
    city: CITY,
    key: "ny_mitigation",
    category: "termination",
    title: "Landlord must try to re-rent after an early move-out",
    requirement:
      "If the tenant moves out early, the landlord must make a good-faith effort to re-rent the apartment. A clause exempting the landlord from that duty, or charging the full rest of the term regardless, is void.",
    citation: "NY RPL § 227-e",
    sourceUrl: `${NY}/RPP/227-E`,
    limitText: "duty to mitigate",
    active: true,
  },
  {
    city: CITY,
    key: "ny_dv_termination",
    category: "termination",
    title: "Domestic-violence victim may terminate the lease",
    requirement:
      "A tenant or household member who is a victim of domestic violence may terminate the lease on 30 days' written notice without penalty. A lease cannot take that right away.",
    citation: "NY RPL § 227-c",
    sourceUrl: `${NY}/RPP/227-C`,
    limitText: "early exit",
    active: true,
  },
  {
    city: CITY,
    key: "ny_senior_termination",
    category: "termination",
    title: "Tenant 62+ or disabled may terminate to move to care or family",
    requirement:
      "A tenant aged 62 or older, or an individual with a disability, may terminate the lease with 30 days' written notice when moving to a health care facility, adult care facility, senior housing or a family member's home.",
    citation: "NY RPL § 227-a",
    sourceUrl: `${NY}/RPP/227-A`,
    limitText: "30 days",
    active: true,
  },

  /* ---------------- discrimination ---------------- */
  {
    city: CITY,
    key: "ny_source_of_income",
    category: "discrimination",
    title: "Housing vouchers (Section 8) must be accepted",
    requirement:
      "A landlord may not refuse or restrict a tenant because of lawful source of income, including Section 8 vouchers, and may not impose extra conditions on voucher holders.",
    citation: "NY Exec. Law § 296(2)(a)",
    sourceUrl: `${NY}/EXC/296`,
    limitText: "vouchers accepted",
    active: true,
  },
  {
    city: CITY,
    key: "ny_familial_status",
    category: "discrimination",
    title: "No families-with-children bans",
    requirement:
      "A landlord may not refuse or restrict a tenant because they have children (familial status). 'Adults only' or 'no children' clauses are discrimination.",
    citation: "NY Exec. Law § 296(2)(a)",
    sourceUrl: `${NY}/EXC/296`,
    limitText: "children allowed",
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
