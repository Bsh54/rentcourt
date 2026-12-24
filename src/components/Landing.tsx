import {
  FINDINGS,
  SAMPLE_LEASE,
  STEPS,
  TOTAL_RECOVERABLE_CENTS,
  formatMoney,
} from '../data/sample'
import { Icon, type IconName } from './Icon'
import Examples from './Examples'

interface LandingProps {
  onStart: () => void
  onSample: () => void
  onUseExample?: (file: string, title: string) => void
}

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'scale',
    title: 'Every rule is cited',
    text: 'Each finding links to the exact New York statute it breaks: NY GOL § 7-108, NY RPL § 238-a, RPL § 235-b. No black box, no "AI says so".',
  },
  {
    icon: 'search',
    title: 'Quotes, not guesses',
    text: 'We show you the clause verbatim, with its number and page, so you can check it yourself in ten seconds.',
  },
  {
    icon: 'mail',
    title: 'A letter, ready in your Gmail',
    text: 'The demand letter lands as a draft in your own Gmail, listing each illegal clause and the law behind it. Review it and hit send.',
  },
  {
    icon: 'building',
    title: 'We check your landlord',
    text: 'We pull your landlord\u2019s public footprint and their open NYC HPD building violations, so you know who you are dealing with.',
  },
  {
    icon: 'mic',
    title: 'Talk to your case file',
    text: 'Record a quick voice note about what happened. We transcribe it and keep it with your lease and findings.',
  },
  {
    icon: 'brain',
    title: 'Remembers your case',
    text: 'Your lease, your findings and your landlord are saved to your profile. Next time a new lease shows up, RentCourt already knows your history.',
  },
]

const AUDIENCE: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'key',
    title: 'First-time renters',
    text: 'Signing your first NYC lease and not sure what is normal? We point at the parts that are not.',
  },
  {
    icon: 'cap',
    title: 'Students & newcomers',
    text: 'Just landed in New York and got a lease dropped on you? Drop it here before you sign anything.',
  },
  {
    icon: 'repeat',
    title: 'Anyone renewing',
    text: 'Your landlord handed you a renewal with a few new clauses? Compare it against the law before you sign.',
  },
]

const FAQ = [
  {
    q: 'Is this legal advice?',
    a: 'It is plain-language analysis of your lease against public New York State statutes, with a citation for every finding. It is not a law firm and it does not replace a lawyer, but it tells you exactly which clauses to ask about.',
  },
  {
    q: 'Which leases work?',
    a: 'Any residential lease PDF from New York State. No lease handy? Use the sample NYC lease and see the full report in seconds.',
  },
  {
    q: 'Where does the law come from?',
    a: 'Straight from nysenate.gov and nyc.gov: the pages for GOL § 7-108, RPL § 238-a and RPL § 235-b are fetched live and cited every time. When the legislature changes something, RentCourt reads the new page.',
  },
  {
    q: 'Do you store my lease?',
    a: 'Your PDF is stored in Convex file storage, linked only to your account. You can delete it at any time.',
  },
  {
    q: 'What does it cost?',
    a: 'Free during Build Break. Upload a lease or try the sample; no signup needed to look around.',
  },
]

export default function Landing({ onStart, onSample, onUseExample }: LandingProps) {
  return (
    <main>
      {/* ============ HERO ============ */}
      <section className="relative overflow-hidden border-b-4 border-retro-black">
        <div className="pixel-grid pointer-events-none absolute inset-0 opacity-70" />
        <div className="scanlines pointer-events-none absolute inset-0 opacity-40" />

        <div className="relative mx-auto max-w-5xl px-4 pb-14 pt-6 md:px-8 md:pb-20 md:pt-8">
          {/* breadcrumb */}
          <p className="mb-8 font-retro text-[17px] uppercase tracking-wider text-retro-black/60">
            Home <span className="mx-1">/</span> For New York tenants
          </p>

          <div className="mx-auto max-w-3xl text-center">
            <span className="eyebrow mb-6">
              <Icon name="scale" className="h-4 w-4" />
              LEASE CHECKER · NEW YORK
            </span>

            <h1 className="font-pixel text-4xl uppercase leading-[1.08] tracking-tight text-retro-white text-pixel-shadow [-webkit-text-stroke:2px_black] md:text-[64px] md:leading-[1.05]">
              Know what
              <br className="hidden md:block" /> you&rsquo;re{' '}
              <span className="text-retro-yellow">signing.</span>
            </h1>

            <p className="mx-auto mt-7 max-w-xl text-base font-bold leading-relaxed text-retro-black/80 md:text-lg">
              Drop in your NYC lease. RentCourt reads every clause, checks it against New York
              tenant law, and shows you, with the statute cited, what&rsquo;s illegal and how
              much it&rsquo;s costing you.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <button onClick={onStart} className="btn-pixel text-sm md:text-base">
                <Icon name="upload" className="h-4 w-4" />
                Upload your lease
              </button>
              <button onClick={onSample} className="btn-pixel-ghost text-sm md:text-base">
                <Icon name="eye" className="h-4 w-4" />
                See a sample report
              </button>
            </div>

            <p className="mt-6 font-retro text-[19px] uppercase tracking-wide text-retro-black/60">
              PDF in · 11 seconds · cites NY law · $0 to try
            </p>
          </div>
        </div>
      </section>

      {/* ============ HOW IT WORKS ============ */}
      <section id="how" className="scroll-mt-20 px-4 py-16 md:px-8 md:py-20">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8 flex flex-col items-center gap-3 text-center">
            <span className="eyebrow">HOW IT WORKS</span>
            <h2 className="font-pixel text-2xl uppercase text-retro-black md:text-4xl">
              Four steps. No fine print.
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.n} className="comic-panel p-5">
                <div className="font-pixel text-2xl text-retro-yellow text-pixel-yellow-shadow">
                  {s.n}
                </div>
                <h3 className="mt-2 font-pixel text-[15px] uppercase leading-tight text-retro-black">
                  {s.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-retro-black/75">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ SAMPLE REPORT PREVIEW ============ */}
      <section className="border-y-4 border-retro-black bg-retro-white px-4 py-16 md:px-8 md:py-20">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8 flex flex-col items-center gap-3 text-center">
            <span className="eyebrow">LIVE OUTPUT</span>
            <h2 className="font-pixel text-2xl uppercase text-retro-black md:text-4xl">
              What we found in a real NYC lease
            </h2>
            <p className="max-w-xl text-sm font-bold text-retro-black/70">
              {SAMPLE_LEASE.building} · {SAMPLE_LEASE.filename} ·{' '}
              {SAMPLE_LEASE.clausesChecked} clauses checked
            </p>
            <p className="max-w-2xl text-xs font-bold uppercase tracking-wide text-retro-black/50">
              29 New York rules: deposits, fees, late charges, habitability, heat, hot water,
              smoke and CO detectors, window guards, lead paint, entry, roommates, sublet,
              notices, eviction, discrimination
            </p>
          </div>

          <div className="mb-6 flex flex-wrap items-center justify-center gap-3">
            <span className="border-2 border-retro-black bg-retro-red px-3 py-1 font-pixel text-[11px] uppercase text-retro-white shadow-pixel-small">
              {FINDINGS.length} violations
            </span>
            <span className="border-2 border-retro-black bg-retro-yellow px-3 py-1 font-pixel text-[11px] uppercase text-retro-black shadow-pixel-small">
              {formatMoney(TOTAL_RECOVERABLE_CENTS)} recoverable
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {FINDINGS.map((f) => (
              <div key={f.id} className="comic-panel p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-retro text-[17px] uppercase tracking-wider text-retro-black/60">
                    Clause {f.clauseNumber} · p.{f.page}
                  </span>
                  <span className="border-2 border-retro-black bg-retro-red px-2 py-0.5 font-pixel text-[10px] uppercase text-retro-white">
                    Violation
                  </span>
                </div>
                <h3 className="mt-2 font-pixel text-[14px] uppercase leading-snug text-retro-black">
                  {f.title}
                </h3>
                <p className="mt-2 border-l-4 border-retro-black bg-retro-yellow/25 px-3 py-2 font-retro text-[18px] leading-snug text-retro-black/90">
                  “{f.quote}”
                </p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-retro text-[17px] text-retro-black/70">
                    <Icon name="scale" className="h-4 w-4" />
                    {f.citation}
                  </span>
                  <span className="font-pixel text-sm text-retro-black">
                    {formatMoney(f.estimatedValueCents)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 text-center">
            <button onClick={onSample} className="btn-pixel-ghost">
              Open the full report →
            </button>
          </div>
        </div>
      </section>

      {/* ============ REAL LEASE EXAMPLES ============ */}
      <Examples onUse={onUseExample} />

      {/* ============ FEATURES ============ */}
      <section id="features" className="scroll-mt-20 px-4 py-16 md:px-8 md:py-20">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8 flex flex-col items-center gap-3 text-center">
            <span className="eyebrow">FEATURES</span>
            <h2 className="font-pixel text-2xl uppercase text-retro-black md:text-4xl">
              Built to be believed
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="comic-panel p-5">
                <div className="flex h-10 w-10 items-center justify-center border-[3px] border-retro-black bg-retro-yellow shadow-pixel-small">
                  <Icon name={f.icon} className="h-5 w-5" />
                </div>
                <h3 className="mt-3 font-pixel text-[14px] uppercase leading-snug text-retro-black">
                  {f.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-retro-black/75">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ WHO IT'S FOR ============ */}
      <section className="border-t-4 border-retro-black bg-retro-white px-4 py-16 md:px-8 md:py-20">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8 flex flex-col items-center gap-3 text-center">
            <span className="eyebrow">WHO IT&rsquo;S FOR</span>
            <h2 className="font-pixel text-2xl uppercase text-retro-black md:text-4xl">
              If you rent in New York, this is for you
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {AUDIENCE.map((a) => (
              <div key={a.title} className="comic-panel p-6">
                <div className="flex h-10 w-10 items-center justify-center border-[3px] border-retro-black bg-retro-yellow shadow-pixel-small">
                  <Icon name={a.icon} className="h-5 w-5" />
                </div>
                <h3 className="mt-2 font-pixel text-[14px] uppercase leading-snug text-retro-black">
                  {a.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-retro-black/75">{a.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ FAQ ============ */}
      <section id="faq" className="scroll-mt-20 px-4 py-16 md:px-8 md:py-20">
        <div className="mx-auto max-w-3xl">
          <div className="mb-8 flex flex-col items-center gap-3 text-center">
            <span className="eyebrow">FAQ</span>
            <h2 className="font-pixel text-2xl uppercase text-retro-black md:text-4xl">
              Questions, answered
            </h2>
          </div>

          <div className="space-y-4">
            {FAQ.map((item) => (
              <details key={item.q} className="comic-panel group p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-pixel text-[13px] uppercase leading-snug text-retro-black [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center border-2 border-retro-black bg-retro-yellow font-pixel text-xs transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 border-t-2 border-retro-black/15 pt-3 text-sm leading-relaxed text-retro-black/80">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ============ CTA BAND ============ */}
      <section className="border-y-4 border-retro-black bg-retro-yellow px-4 py-14 md:px-8 md:py-16">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-6 text-center">
          <h2 className="font-pixel text-2xl uppercase leading-tight text-retro-black md:text-4xl">
            Ready to know what you&rsquo;re signing?
          </h2>
          <p className="max-w-xl text-sm font-bold text-retro-black/80 md:text-base">
            Upload your lease or try the sample. In 11 seconds you will know which clauses to
            fight before you put your name on the line.
          </p>
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <button
              onClick={onStart}
              className="btn-pixel-ghost !bg-retro-black !text-retro-white"
            >
              <Icon name="upload" className="h-4 w-4" />
              Upload your lease
            </button>
            <button onClick={onSample} className="btn-pixel-ghost">
              See the sample report
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}
