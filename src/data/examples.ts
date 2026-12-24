/**
 * Real, publicly published lease documents used as "try it on a real lease"
 * examples. Each is an actual state Association-of-Realtors (or standard) lease
 * fetched from the web and hosted under /samples/examples/. Judged against New
 * York law, each one breaks several NY tenant-protection rules. The violation
 * counts below were measured by running each document through the live pipeline
 * (deterministic engine + LLM verification), so they are real, not claimed.
 */
export interface LeaseExample {
  id: string
  title: string
  origin: string
  file: string
  violations: number
  blurb: string
}

export const LEASE_EXAMPLES: LeaseExample[] = [
  {
    id: 'virginia',
    title: 'Virginia Realtors lease',
    origin: 'Virginia Association of Realtors, Form 200',
    file: 'samples/examples/virginia-realtors-lease.pdf',
    violations: 8,
    blurb:
      'A standard Virginia Realtors lease. Against New York law it breaks several rules: late fee, deposit return, deposit interest, returned-check fee, one-way attorney fees, detectors and more.',
  },
  {
    id: 'texas',
    title: 'Texas Realtors lease',
    origin: 'Texas Association of Realtors, Residential Lease',
    file: 'samples/examples/texas-realtors-lease.pdf',
    violations: 6,
    blurb:
      'The widely used Texas Realtors lease. In New York it breaks several rules, including entry without notice, deposit interest kept by the landlord and a late fee with no grace period.',
  },
  {
    id: 'utah',
    title: 'Utah Realtors lease',
    origin: 'Utah Association of Realtors, Lease Agreement',
    file: 'samples/examples/utah-realtors-lease.pdf',
    violations: 5,
    blurb:
      'A Utah Realtors lease. New York flags clauses like a deposit not held in trust, a 10% late fee, a $25 returned-check fee, entry rights and no duty to re-rent.',
  },
  {
    id: 'south-carolina',
    title: 'South Carolina Realtors lease',
    origin: 'South Carolina Association of Realtors, Form 410',
    file: 'samples/examples/south-carolina-realtors-lease.pdf',
    violations: 4,
    blurb:
      'A South Carolina Realtors lease. Several clauses break New York law: tenant-provided detectors, landlord entry, a slow deposit return and a repairs term.',
  },
  {
    id: 'georgia',
    title: 'Georgia Realtors lease',
    origin: 'Georgia Association of Realtors, Residential Lease',
    file: 'samples/examples/georgia-realtors-lease.pdf',
    violations: 3,
    blurb:
      'A Georgia Realtors lease. New York flags clauses like a blanket sublet ban, deposit interest kept by the holder and an application fee.',
  },
  {
    id: 'tennessee',
    title: 'Tennessee Realtors lease',
    origin: 'Tennessee Realtors, Form RF421',
    file: 'samples/examples/tennessee-realtors-lease.pdf',
    violations: 3,
    blurb:
      'A Tennessee Realtors lease. Several clauses break New York law: a 10% late charge, a vague deposit return and no duty to mitigate after an early move-out.',
  },
]
