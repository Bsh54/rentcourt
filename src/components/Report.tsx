import { useState } from 'react'
import type {
  FindingView,
  HpdCheckView,
  LandlordCheckView,
  LetterDeliveryView,
  MemoryView,
  ReportData,
} from '../lib/types'
import { Icon } from './Icon'

interface ReportProps {
  data: ReportData
  onRestart: () => void
  /** Live-only: (re)create the Gmail draft via Composio, e.g. after connecting. */
  onCreateDraft?: () => Promise<any> | void
}

const formatMoney = (cents: number) => '$' + Math.round(cents / 100).toLocaleString('en-US')

/* ---------------- finding card ---------------- */

function FindingCard({ f, index }: { f: FindingView; index: number }) {
  const reported = f.engine === 'statement'
  return (
    <article className="comic-panel p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-retro text-[18px] uppercase tracking-wider text-retro-black/60">
          {reported ? `#${index + 1} · You reported this` : `#${index + 1} · Clause ${f.clauseNumber} · page ${f.page}`}
        </span>
        <span className="inline-flex items-center gap-1 border-2 border-retro-black bg-retro-red px-2.5 py-0.5 font-pixel text-[10px] uppercase text-retro-white">
          <Icon name="x" className="h-3 w-3" />
          Violation
        </span>
      </div>

      <h3 className="mt-3 font-pixel text-base uppercase leading-snug text-retro-black md:text-lg">
        {f.title}
      </h3>

      <blockquote className="mt-3 border-l-4 border-retro-black bg-retro-yellow/25 px-4 py-3">
        <div className="font-retro text-[16px] uppercase tracking-wider text-retro-black/55">
          {reported ? 'You said' : 'Lease says'}
        </div>
        <p className="mt-1 font-retro text-[20px] leading-snug text-retro-black">
          “{f.evidenceQuote}”
        </p>
      </blockquote>

      <p className="mt-3 text-sm leading-relaxed text-retro-black/85 md:text-[15px]">
        {f.explanation}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t-2 border-retro-black/15 pt-3">
        <a
          href={f.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="group inline-flex items-center gap-2 border-2 border-retro-black bg-retro-white px-2.5 py-1 font-retro text-[18px] text-retro-black shadow-pixel-small transition-transform hover:-translate-y-0.5"
        >
          <Icon name="scale" className="h-4 w-4 shrink-0" />
          {f.citation}{' '}
          <span className="underline decoration-retro-yellow decoration-2">
            {f.sourceLabel} ↗
          </span>
        </a>
        <span className="font-pixel text-sm text-retro-black">
          ~{formatMoney(f.estimatedValueCents)}
        </span>
      </div>
    </article>
  )
}

/* ---------------- letter card ---------------- */

function LetterCard({
  data,
  onCreateDraft,
}: {
  data: ReportData
  onCreateDraft?: () => Promise<any> | void
}) {
  return (
    <div className="comic-panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-retro-black bg-retro-yellow px-4 py-2">
        <span className="inline-flex items-center gap-1.5 font-pixel text-[12px] uppercase">
          <Icon name="mail" className="h-4 w-4" />
          Letter to your landlord
        </span>
        <span className="font-retro text-[17px] uppercase tracking-wide">
          Mastra letterWriter · ready to send
        </span>
      </div>

      <pre className="max-h-[360px] overflow-auto whitespace-pre-wrap bg-retro-white px-5 py-4 font-retro text-[18px] leading-snug text-retro-black/90">
        {data.letter.body || 'Writing your letter…'}
      </pre>

      <DeliveryRow delivery={data.delivery} onCreateDraft={onCreateDraft} />
    </div>
  )
}

/* ---------------- Composio Gmail delivery ---------------- */

function DeliveryRow({
  delivery,
  onCreateDraft,
}: {
  delivery?: LetterDeliveryView | null
  onCreateDraft?: () => Promise<any> | void
}) {
  const [creating, setCreating] = useState(false)
  if (!delivery) return null
  const status = delivery.status

  const base =
    'flex flex-wrap items-center gap-2 border-t-[3px] border-retro-black bg-retro-white px-4 py-2.5'

  const createBtn = onCreateDraft ? (
    <button
      onClick={async () => {
        setCreating(true)
        try {
          await onCreateDraft()
        } finally {
          setCreating(false)
        }
      }}
      disabled={creating}
      className="ml-auto inline-flex items-center gap-1.5 border-2 border-retro-black bg-retro-white px-2.5 py-1 font-pixel text-[10px] uppercase text-retro-black shadow-pixel-small transition-transform hover:-translate-y-0.5 disabled:opacity-60"
    >
      {creating ? 'Creating…' : "I've connected, create draft"}
    </button>
  ) : null

  if (status === 'drafted') {
    return (
      <div className={base}>
        <span className="inline-flex items-center gap-1 border-2 border-retro-black bg-retro-green px-2 py-0.5 font-pixel text-[9px] uppercase text-retro-white">
          <Icon name="check" className="h-3 w-3" />
          in your Gmail drafts
        </span>
        <span className="font-retro text-[17px] tracking-wide text-retro-black/70">
          Composio · review the recipient and hit send
        </span>
        {delivery.draftUrl && (
          <a
            href={delivery.draftUrl}
            target="_blank"
            rel="noreferrer"
            className="ml-auto inline-flex items-center gap-1.5 border-2 border-retro-black bg-retro-yellow px-2.5 py-1 font-pixel text-[10px] uppercase text-retro-black shadow-pixel-small transition-transform hover:-translate-y-0.5"
          >
            Open Gmail ↗
          </a>
        )}
      </div>
    )
  }

  if (status === 'connect_required') {
    return (
      <div className={base}>
        <span className="inline-flex items-center gap-1 border-2 border-retro-black bg-retro-white px-2 py-0.5 font-pixel text-[9px] uppercase text-retro-black">
          <Icon name="mail" className="h-3 w-3" />
          connect gmail
        </span>
        <span className="font-retro text-[17px] tracking-wide text-retro-black/70">
          {delivery.message ?? 'Connect Gmail once to drop this into your drafts.'}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {delivery.connectUrl && (
            <a
              href={delivery.connectUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 border-2 border-retro-black bg-retro-yellow px-2.5 py-1 font-pixel text-[10px] uppercase text-retro-black shadow-pixel-small transition-transform hover:-translate-y-0.5"
            >
              Connect Gmail ↗
            </a>
          )}
          {createBtn}
        </div>
      </div>
    )
  }

  // pending / not_configured / error → one quiet info line
  return (
    <div className={base}>
      <span className="inline-flex items-center gap-1 border-2 border-retro-black bg-retro-white px-2 py-0.5 font-pixel text-[9px] uppercase text-retro-black">
        <Icon name={status === 'error' ? 'x-plain' : 'clock'} className="h-3 w-3" />
        {status === 'error' ? 'delivery error' : 'gmail delivery'}
      </span>
      <span className="font-retro text-[17px] tracking-wide text-retro-black/65">
        {delivery.error ?? delivery.message ?? 'Composio · Gmail delivery'}
      </span>
    </div>
  )
}

/* ---------------- Treg landlord check card ---------------- */

function LandlordCheckCard({
  check,
  landlordName,
}: {
  check?: LandlordCheckView | null
  landlordName: string
}) {
  const status = check?.status ?? 'pending'
  const badge =
    status === 'ok'
      ? { icon: 'check' as const, label: 'Treg checked', cls: 'bg-retro-green text-retro-white' }
      : status === 'error'
        ? { icon: 'x-plain' as const, label: 'lookup error', cls: 'bg-retro-red text-retro-white' }
        : status === 'not_configured'
          ? { icon: 'key' as const, label: 'key pending', cls: 'bg-retro-white text-retro-black' }
          : { icon: 'clock' as const, label: 'pending', cls: 'bg-retro-white text-retro-black' }

  return (
    <div className="comic-panel overflow-hidden">
      <div className="flex items-center justify-between border-b-[3px] border-retro-black bg-retro-yellow px-4 py-2">
        <span className="inline-flex items-center gap-1.5 font-pixel text-[12px] uppercase">
          <Icon name="building" className="h-4 w-4" />
          Landlord check
        </span>
        <span className="font-retro text-[17px] uppercase tracking-wide">Treg · MCP</span>
      </div>

      <div className="bg-retro-white px-4 py-3">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 border-2 border-retro-black px-2 py-0.5 font-pixel text-[9px] uppercase ${badge.cls}`}
          >
            <Icon name={badge.icon} className="h-3 w-3" />
            {badge.label}
          </span>
          <span className="font-retro text-[17px] uppercase tracking-wide text-retro-black/60">
            {landlordName}
          </span>
        </div>

        {status === 'ok' && check?.summary ? (
          <p className="max-h-40 overflow-auto whitespace-pre-wrap font-retro text-[18px] leading-snug text-retro-black/90">
            {check.summary}
          </p>
        ) : status === 'error' ? (
          <p className="font-retro text-[18px] leading-snug text-retro-black/70">
            {check?.error ?? 'Treg lookup failed'}
          </p>
        ) : status === 'not_configured' ? (
          <p className="font-retro text-[18px] leading-snug text-retro-black/70">
            {check?.summary ?? 'Treg not connected yet.'}
          </p>
        ) : (
          <p className="font-retro text-[18px] leading-snug text-retro-black/60">
            Looking up the landlord record…
          </p>
        )}
      </div>
    </div>
  )
}

/* ---------------- Anchor Browser HPD card ---------------- */

function HpdCheckCard({ check }: { check?: HpdCheckView | null }) {
  const status = check?.status ?? 'pending'
  const badge =
    status === 'ok'
      ? { icon: 'check' as const, label: 'HPD checked', cls: 'bg-retro-green text-retro-white' }
      : status === 'error'
        ? { icon: 'x-plain' as const, label: 'lookup error', cls: 'bg-retro-red text-retro-white' }
        : status === 'not_configured'
          ? { icon: 'key' as const, label: 'key pending', cls: 'bg-retro-white text-retro-black' }
          : { icon: 'clock' as const, label: 'pending', cls: 'bg-retro-white text-retro-black' }

  return (
    <div className="comic-panel overflow-hidden">
      <div className="flex items-center justify-between border-b-[3px] border-retro-black bg-retro-yellow px-4 py-2">
        <span className="inline-flex items-center gap-1.5 font-pixel text-[12px] uppercase">
          <Icon name="building" className="h-4 w-4" />
          HPD violations
        </span>
        <span className="font-retro text-[17px] uppercase tracking-wide">Anchor Browser</span>
      </div>

      <div className="bg-retro-white px-4 py-3">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 border-2 border-retro-black px-2 py-0.5 font-pixel text-[9px] uppercase ${badge.cls}`}
          >
            <Icon name={badge.icon} className="h-3 w-3" />
            {badge.label}
          </span>
          <span className="font-retro text-[17px] uppercase tracking-wide text-retro-black/60">
            NYC HPD Online
          </span>
        </div>

        {status === 'ok' && check?.summary ? (
          <p className="max-h-40 overflow-auto whitespace-pre-wrap font-retro text-[18px] leading-snug text-retro-black/90">
            {check.summary}
          </p>
        ) : status === 'error' ? (
          <p className="font-retro text-[18px] leading-snug text-retro-black/70">
            {check?.error ?? 'HPD lookup failed'}
          </p>
        ) : status === 'not_configured' ? (
          <p className="font-retro text-[18px] leading-snug text-retro-black/70">
            {check?.summary ?? 'Anchor Browser not connected yet.'}
          </p>
        ) : (
          <p className="font-retro text-[18px] leading-snug text-retro-black/60">
            Driving a browser through the HPD portal…
          </p>
        )}
      </div>
    </div>
  )
}

/* ---------------- Supermemory card ---------------- */

function MemoryCard({
  memory,
  buildingName,
}: {
  memory?: MemoryView | null
  buildingName: string
}) {
  const saved = memory?.status === 'saved'
  return (
    <div className="comic-panel overflow-hidden">
      <div className="flex items-center justify-between border-b-[3px] border-retro-black bg-retro-yellow px-4 py-2">
        <span className="inline-flex items-center gap-1.5 font-pixel text-[12px] uppercase">
          <Icon name="brain" className="h-4 w-4" />
          We remember you
        </span>
        <span className="font-retro text-[17px] uppercase tracking-wide">Supermemory · tenant memory</span>
      </div>

      <div className="bg-retro-white px-4 py-3">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 border-2 border-retro-black px-2 py-0.5 font-pixel text-[9px] uppercase ${
              saved ? 'bg-retro-green text-retro-white' : 'bg-retro-white text-retro-black'
            }`}
          >
            <Icon name={saved ? 'check' : 'clock'} className="h-3 w-3" />
            {saved ? 'saved to memory' : 'local only'}
          </span>
          <span className="font-retro text-[17px] uppercase tracking-wide text-retro-black/60">
            {buildingName}
          </span>
        </div>

        {memory ? (
          <>
            <p className="font-retro text-[18px] leading-snug text-retro-black/90">
              {memory.summary}
            </p>
            {Boolean(memory.priorCount) && (
              <p className="mt-2 inline-flex items-start gap-1.5 font-retro text-[17px] uppercase tracking-wide text-retro-black/70">
                <Icon name="history" className="mt-1 h-4 w-4 shrink-0" />
                <span>
                  You have reviewed {memory.priorCount} earlier lease
                  {memory.priorCount === 1 ? '' : 's'} from {memory.landlord ?? 'this landlord'}.
                  We remember you.
                </span>
              </p>
            )}
            {memory.supermemoryId && (
              <p className="mt-1 font-retro text-[15px] uppercase tracking-wider text-retro-black/45">
                supermemory id · {String(memory.supermemoryId).slice(0, 18)}
              </p>
            )}
          </>
        ) : (
          <p className="font-retro text-[18px] leading-snug text-retro-black/60">
            Saving this lease to your tenant memory…
          </p>
        )}
      </div>
    </div>
  )
}

/* ---------------- report ---------------- */

export default function Report({ data, onRestart, onCreateDraft }: ReportProps) {
  const reportedFindings = data.findings.filter((f) => f.engine === 'statement')
  const clauseFindings = data.findings.filter((f) => f.engine !== 'statement')
  return (
    <main className="px-4 py-8 md:px-8 md:py-10">
      <div className="mx-auto max-w-5xl">
        {/* report header */}
        <div className="mb-8">
          <p className="flex flex-wrap items-center gap-2 font-retro text-[18px] uppercase tracking-wider text-retro-black/55">
            Report · {data.buildingName} · {data.filename}
            {data.live && (
              <span className="inline-flex items-center gap-1 border-2 border-retro-black bg-retro-green px-1.5 font-pixel text-[9px] uppercase text-retro-white">
                <Icon name="dot" className="h-2.5 w-2.5" />
                live · convex
              </span>
            )}
          </p>

          <div className="mt-3 grid gap-5 md:grid-cols-[1.3fr_1fr]">
            <div className="comic-panel border-retro-black bg-retro-yellow p-5 md:p-6">
              <p className="font-retro text-[18px] uppercase tracking-wider text-retro-black/70">
                Estimated recoverable
              </p>
              <p className="mt-1 font-pixel text-4xl leading-none text-retro-black md:text-5xl">
                {formatMoney(data.totalRecoverableCents)}
              </p>
              <p className="mt-3 font-retro text-[19px] leading-snug text-retro-black/80">
                {data.findings.length} violations found across {data.clausesChecked} clauses in{' '}
                {data.filename}. Every one cites the New York statute it breaks.
              </p>
            </div>

            <div className="comic-panel p-5">
              <dl className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="font-retro text-[18px] uppercase tracking-wide text-retro-black/60">
                    Tenant
                  </dt>
                  <dd className="font-pixel text-[12px] uppercase">{data.tenantName}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="font-retro text-[18px] uppercase tracking-wide text-retro-black/60">
                    Landlord
                  </dt>
                  <dd className="font-pixel text-[12px] uppercase">{data.landlordName}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="font-retro text-[18px] uppercase tracking-wide text-retro-black/60">
                    Monthly rent
                  </dt>
                  <dd className="font-pixel text-[12px] uppercase">
                    {formatMoney(data.monthlyRentCents)}/mo
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="font-retro text-[18px] uppercase tracking-wide text-retro-black/60">
                    Violations
                  </dt>
                  <dd className="font-pixel text-[12px] uppercase text-retro-red">
                    {data.findings.length}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        {/* landlord check (Treg) + tenant memory (Supermemory) */}
        {data.live && (
          <div className="mb-8 grid gap-5 md:grid-cols-2">
            <LandlordCheckCard check={data.landlordCheck} landlordName={data.landlordName} />
            <HpdCheckCard check={data.hpdCheck} />
            <MemoryCard memory={data.memory} buildingName={data.buildingName} />
          </div>
        )}

        {/* findings from the lease */}
        <section className="mb-10">
          <h2 className="mb-4 flex items-center gap-3 font-pixel text-lg uppercase md:text-xl">
            <span className="border-2 border-retro-black bg-retro-red px-2 py-0.5 font-pixel text-[11px] uppercase text-retro-white">
              Illegal
            </span>
            What we found
          </h2>
          <div className="grid gap-5 md:grid-cols-2">
            {clauseFindings.map((f, i) => (
              <FindingCard key={`${f.clauseNumber}-${i}`} f={f} index={i} />
            ))}
          </div>
        </section>

        {/* issues the tenant reported (voice note) */}
        {reportedFindings.length > 0 && (
          <section className="mb-10">
            <h2 className="mb-2 flex items-center gap-3 font-pixel text-lg uppercase md:text-xl">
              <span className="border-2 border-retro-black bg-retro-black px-2 py-0.5 font-pixel text-[11px] uppercase text-retro-yellow">
                You said
              </span>
              What you told us
            </h2>
            <p className="mb-4 font-retro text-[18px] leading-snug text-retro-black/60">
              Based on your voice note. Each one is matched to the New York right it implicates, with the statute cited.
            </p>
            <div className="grid gap-5 md:grid-cols-2">
              {reportedFindings.map((f, i) => (
                <FindingCard key={`reported-${i}`} f={f} index={i} />
              ))}
            </div>
          </section>
        )}

        {/* ok clauses */}
        {data.okClauses.length > 0 && (
          <section className="mb-10">
            <h2 className="mb-4 flex items-center gap-3 font-pixel text-lg uppercase md:text-xl">
              <span className="border-2 border-retro-black bg-retro-green px-2 py-0.5 font-pixel text-[11px] uppercase text-retro-white">
                OK
              </span>
              These clauses are fine
            </h2>
            <div className="space-y-3">
              {data.okClauses.map((c) => (
                <div
                  key={c.clauseNumber}
                  className="flex items-start gap-3 border-[3px] border-retro-black bg-retro-white px-4 py-3"
                >
                  <Icon name="check" className="mt-1 h-3.5 w-3.5 shrink-0 text-retro-green" />
                  <div>
                    <div className="font-retro text-[16px] uppercase tracking-wider text-retro-black/55">
                      Clause {c.clauseNumber} · page {c.page}
                    </div>
                    <p className="font-retro text-[19px] leading-snug text-retro-black/85">
                      {c.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* demand letter */}
        <section className="mb-10">
          <LetterCard data={data} onCreateDraft={onCreateDraft} />
        </section>

        <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
          <button onClick={onRestart} className="btn-pixel-ghost">
            <Icon name="repeat" className="h-4 w-4" />
            Check another lease
          </button>
          <button onClick={onRestart} className="btn-pixel">
            Start over
          </button>
        </div>
      </div>
    </main>
  )
}
