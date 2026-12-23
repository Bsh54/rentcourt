import { useEffect, useState } from 'react'
import { Icon } from './Icon'

export interface PipelineStep {
  label: string
  detail: string
  state: 'done' | 'running' | 'pending'
}

interface AnalyzingProps {
  /** Live mode: steps computed from the Convex lease document. */
  steps?: PipelineStep[]
  progress?: number
  filename?: string
  subtitle?: string
  /** Live mode: true once the lease document hits status "done". */
  done?: boolean
  onDone: () => void
}

const PIPELINE = [
  {
    label: 'Reading your lease',
    detail: 'nyc-sample-lease.pdf · 8 pages → 6,412 chars',
  },
  {
    label: 'Fetching New York law',
    detail: 'nysenate.gov · GOL § 7-108 · RPL § 238-a · RPL § 235-b',
  },
  {
    label: 'Reading every clause',
    detail: '18 clauses found · 4 flagged for review',
  },
  {
    label: 'Checking against NY rules',
    detail: '4 violations · $4,700 recoverable',
  },
  {
    label: 'Writing your letter',
    detail: 'demand-letter.txt · ready to send',
  },
  {
    label: 'Rendering your video',
    detail: 'Hedra avatar · 30s summary',
  },
]

export default function Analyzing({
  steps,
  progress,
  filename = 'nyc-sample-lease.pdf',
  subtitle = 'Sara Doe · Maple Apartments',
  done = false,
  onDone,
}: AnalyzingProps) {
  const live = Boolean(steps)
  const [active, setActive] = useState(0)

  // static (offline) timer
  useEffect(() => {
    if (live) return
    if (active >= PIPELINE.length) {
      const t = setTimeout(onDone, 700)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setActive((a) => a + 1), 1000)
    return () => clearTimeout(t)
  }, [active, live, onDone])

  // live: leave the screen when the Convex pipeline finishes
  useEffect(() => {
    if (!live || !done) return
    const t = setTimeout(onDone, 700)
    return () => clearTimeout(t)
  }, [live, done, onDone])

  const staticSteps: PipelineStep[] = PIPELINE.map((s, i) => ({
    label: s.label,
    detail: s.detail,
    state: i < active ? 'done' : i === active ? 'running' : 'pending',
  }))

  const list: PipelineStep[] = steps ?? staticSteps
  const pct = live
    ? (progress ?? Math.round((list.filter((s) => s.state === 'done').length / list.length) * 100))
    : Math.round((Math.min(active, PIPELINE.length) / PIPELINE.length) * 100)

  return (
    <main className="pixel-grid min-h-[calc(100vh-4rem)] px-4 py-10 md:px-8 md:py-14">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 text-center">
          <span className="eyebrow">
            <Icon name="clock" className="h-4 w-4" />
            ANALYZING
          </span>
          <h1 className="mt-4 font-pixel text-2xl uppercase leading-tight text-retro-black md:text-4xl">
            Reading your lease
          </h1>
          <p className="mt-2 font-retro text-[19px] uppercase tracking-wide text-retro-black/60">
            {filename} · {subtitle}
          </p>
        </div>

        <div className="comic-panel p-5 md:p-7">
          {/* progress bar */}
          <div className="mb-5">
            <div className="mb-1 flex items-center justify-between font-retro text-[18px] uppercase tracking-wide text-retro-black/70">
              <span>Progress</span>
              <span>{pct}%</span>
            </div>
            <div className="h-5 w-full border-[3px] border-retro-black bg-retro-white">
              <div
                className="h-full bg-retro-yellow transition-all duration-500"
                style={{ width: `${Math.min(100, pct)}%` }}
              />
            </div>
          </div>

          <ol className="space-y-3">
            {list.map((step) => {
              const state = step.state
              return (
                <li
                  key={step.label}
                  className={`flex items-start gap-3 border-2 px-3 py-2 transition-colors ${
                    state === 'pending'
                      ? 'border-retro-black/15 text-retro-black/35'
                      : state === 'running'
                        ? 'border-retro-black bg-retro-yellow/40 text-retro-black'
                        : 'border-retro-black/40 text-retro-black'
                  }`}
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
                    {state === 'done' ? (
                      <Icon name="check" className="h-3.5 w-3.5" />
                    ) : state === 'running' ? (
                      <Icon name="play" className="h-3 w-3" />
                    ) : (
                      <Icon name="dot" className="h-2.5 w-2.5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="font-pixel text-[12px] uppercase leading-snug">
                      {step.label}
                      {state === 'running' && (
                        <span className="ml-2 font-retro text-[17px] normal-case tracking-normal">
                          working…
                        </span>
                      )}
                    </div>
                    {state !== 'pending' && (
                      <div className="mt-0.5 break-words font-retro text-[17px] leading-snug text-retro-black/65">
                        {step.detail}
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        </div>

        <p className="mt-4 text-center font-retro text-[17px] uppercase tracking-wide text-retro-black/50">
          {live
            ? 'Live from Convex · every step is written to the database as it runs'
            : 'Tip: the sample lease takes about 11 seconds end-to-end'}
        </p>
      </div>
    </main>
  )
}
