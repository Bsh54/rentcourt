export type Verdict = 'violation' | 'ok' | 'unclear'
export type Severity = 'high' | 'medium' | 'low'

export interface Finding {
  id: string
  clauseNumber: number
  page: number
  quote: string
  verdict: Verdict
  severity: Severity
  title: string
  explanation: string
  citation: string
  sourceUrl: string
  sourceLabel: string
  estimatedValueCents: number
}

export const SAMPLE_LEASE = {
  filename: 'nyc-sample-lease.pdf',
  landlord: 'Maple Holdings LLC',
  building: 'Maple Apartments',
  tenant: 'Sara Doe',
  monthlyRentCents: 230000,
  pages: 8,
  clausesChecked: 18,
}

export const FINDINGS: Finding[] = [
  {
    id: 'f-deposit-max',
    clauseNumber: 4,
    page: 2,
    quote:
      "Tenant shall pay a security deposit equal to two (2) months' rent, the sum of $4,600, upon execution of this Lease.",
    verdict: 'violation',
    severity: 'high',
    title: 'Security deposit is 2 months, NY allows 1',
    explanation:
      "New York caps the security deposit at one month's rent. You are being asked for two, that's $2,300 you should not have to hand over.",
    citation: 'NY GOL § 7-108(1-a)(a) (HSTPA 2019)',
    sourceUrl: 'https://www.nysenate.gov/legislation/laws/GOB/7-108',
    sourceLabel: 'nysenate.gov',
    estimatedValueCents: 230000,
  },
  {
    id: 'f-roommate',
    clauseNumber: 5,
    page: 2,
    quote:
      'No person other than the Tenant and those listed in Exhibit A may occupy the Premises.',
    verdict: 'violation',
    severity: 'medium',
    title: 'Occupancy is restricted to the names on the lease',
    explanation:
      'A lease cannot limit occupancy to the tenant and immediate family only. A tenant living there as their primary residence may have one additional occupant and their dependent children.',
    citation: 'NY RPL § 235-f',
    sourceUrl: 'https://www.nysenate.gov/legislation/laws/RPP/235-F',
    sourceLabel: 'nysenate.gov',
    estimatedValueCents: 50000,
  },
  {
    id: 'f-repairs-waiver',
    clauseNumber: 15,
    page: 5,
    quote:
      'Tenant waives the right to demand repairs, and Landlord shall have no obligation to maintain the Premises in good repair.',
    verdict: 'violation',
    severity: 'high',
    title: 'Tenant waives the right to repairs',
    explanation:
      "New York's warranty of habitability cannot be waived by the tenant. A lease clause that gives up the right to repairs is void.",
    citation: 'NY RPL § 235-b',
    sourceUrl: 'https://www.nysenate.gov/legislation/laws/RPP/235-B',
    sourceLabel: 'nysenate.gov',
    estimatedValueCents: 120000,
  },
  {
    id: 'f-deposit-return',
    clauseNumber: 12,
    page: 4,
    quote:
      'Landlord shall return the security deposit within sixty (60) days after Tenant vacates the Premises.',
    verdict: 'violation',
    severity: 'medium',
    title: 'Deposit returned 60 days after move-out, NY says 14',
    explanation:
      "New York requires the deposit back within 14 days after you move out, with an itemized statement. 60 days is 46 days late.",
    citation: 'NY GOL § 7-108(1-a)',
    sourceUrl: 'https://www.nysenate.gov/legislation/laws/GOB/7-108',
    sourceLabel: 'nysenate.gov',
    estimatedValueCents: 100000,
  },
  {
    id: 'f-late-fee',
    clauseNumber: 9,
    page: 3,
    quote:
      'If rent is not received by the first (1st) day of the month, Tenant shall pay a late charge of ten percent (10%) of the monthly rent for each day it remains unpaid.',
    verdict: 'violation',
    severity: 'medium',
    title: 'Late fee is 10% per day, NY caps it at $50 or 5%',
    explanation:
      'New York caps late fees at the lesser of $50 or 5% of the monthly rent. Here it is 10% per day, $230 a day on this lease.',
    citation: 'NY RPL § 238-a(2)',
    sourceUrl: 'https://www.nysenate.gov/legislation/laws/RPP/238-A',
    sourceLabel: 'nysenate.gov',
    estimatedValueCents: 20000,
  },
  {
    id: 'f-late-grace',
    clauseNumber: 9,
    page: 3,
    quote:
      'If rent is not received by the first (1st) day of the month, Tenant shall pay a late charge of ten percent (10%) of the monthly rent for each day it remains unpaid.',
    verdict: 'violation',
    severity: 'medium',
    title: 'Late fee kicks in after 1 day, NY gives 5',
    explanation:
      'A late fee may not be charged unless the rent is still unpaid five days after the due date. A late fee that starts on day one is early.',
    citation: 'NY RPL § 238-a(2)',
    sourceUrl: 'https://www.nysenate.gov/legislation/laws/RPP/238-A',
    sourceLabel: 'nysenate.gov',
    estimatedValueCents: 20000,
  },
  {
    id: 'f-returned-check',
    clauseNumber: 10,
    page: 3,
    quote: 'Tenant shall pay $35 for each returned check.',
    verdict: 'violation',
    severity: 'medium',
    title: 'Returned check fee is $35, NY caps it at $20',
    explanation:
      'New York caps a returned-check fee at $20 (or the actual cost to the landlord, if proven). $35 is $15 over the cap.',
    citation: 'NY RPL § 238-a(2-a); NY GOL § 5-328(3)',
    sourceUrl: 'https://www.nysenate.gov/legislation/laws/RPP/238-A',
    sourceLabel: 'nysenate.gov',
    estimatedValueCents: 1500,
  },
]

export const OK_CLAUSES = [
  { clauseNumber: 2, page: 1, text: 'Tenant shall pay monthly rent of $2,300, due on the first day of each month.' },
  { clauseNumber: 7, page: 2, text: 'Tenant may keep one (1) cat upon written approval of Landlord.' },
  { clauseNumber: 11, page: 3, text: 'This Lease shall be governed by the laws of the State of New York.' },
]

export const TOTAL_RECOVERABLE_CENTS = FINDINGS.reduce(
  (sum, f) => sum + f.estimatedValueCents,
  0,
)

export const formatMoney = (cents: number) =>
  '$' + Math.round(cents / 100).toLocaleString('en-US')

export const LETTER_BODY = `Dear Maple Holdings LLC,

I am writing regarding the residential lease for Apartment 4B at Maple Apartments.

After reviewing the lease against New York State law, I have identified the following clauses that violate tenant protections:

1. Clause 4: Security deposit. The lease requires a security deposit of two (2) months' rent ($4,600). New York law caps the security deposit at one month's rent (NY GOL § 7-108(1-a)(a)). Please reduce the deposit to $2,300.

2. Clause 5: Occupants. The lease bars anyone but the Tenant and the names in Exhibit A. New York law lets a tenant keep one additional occupant and their dependent children (NY RPL § 235-f).

3. Clause 9: Late charge. The lease imposes a late charge of 10% of the monthly rent for each day rent remains unpaid, starting on day one. New York caps late fees at the lesser of $50 or 5% and bars any fee until the rent is 5 days late (NY RPL § 238-a(2)).

4. Clause 10: Returned check. The lease charges $35 per returned check. New York caps the fee at $20 (NY RPL § 238-a(2-a)).

5. Clause 12: Return of deposit. The lease provides for return of the security deposit within 60 days after move-out. New York law requires return within 14 days (NY GOL § 7-108(1-a)(e)).

6. Clause 15: Repairs. The lease waives the tenant's right to demand repairs. The warranty of habitability cannot be waived (NY RPL § 235-b).

Please confirm in writing that these clauses will be amended.

Sincerely,
Sara Doe`

export const STEPS = [
  {
    n: '01',
    title: 'Upload your lease',
    text: 'Drop your NYC lease PDF, or use our sample lease to see it work right now.',
  },
  {
    n: '02',
    title: 'We fetch New York law',
    text: 'Live tenant-rights pages from nysenate.gov and NYC.gov, cited for every rule.',
  },
  {
    n: '03',
    title: 'We read every clause',
    text: 'An agent extracts each clause, quotes it, and compares it to the NY rules.',
  },
  {
    n: '04',
    title: 'Get your report',
    text: 'Illegal clauses, dollars recoverable, and a demand letter ready in your Gmail drafts.',
  },
]
