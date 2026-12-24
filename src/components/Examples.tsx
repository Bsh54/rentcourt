import { useState } from 'react'
import { LEASE_EXAMPLES, type LeaseExample } from '../data/examples'
import { Icon } from './Icon'

/**
 * "See a sample report" opens this screen: a choice of lease documents to run.
 * The first card is our annotated NYC sample (Maple Apartments, known traps);
 * the rest are real, publicly published state Realtor leases hosted under
 * /samples/examples/. Click a page to read the whole PDF; "Use this" runs the
 * real analysis on it.
 */
export default function Examples({
  onUse,
  onSample,
  onHome,
}: {
  onUse: (file: string, title: string) => void | Promise<any>
  onSample: () => void | Promise<any>
  onHome: () => void
}) {
  const base = import.meta.env.BASE_URL || '/'
  const url = (f: string) => `${base}${f}`
  const [open, setOpen] = useState<{ title: string; origin: string; file: string } | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const run = async (id: string, fn: () => void | Promise<any>) => {
    setBusyId(id)
    try {
      await fn()
    } finally {
      setBusyId(null)
    }
  }

  const SAMPLE_FILE = 'samples/nyc-sample-lease.pdf'

  return (
    <main className="pixel-grid min-h-[calc(100vh-4rem)] px-4 py-10 md:px-8 md:py-14">
      <div className="mx-auto max-w-5xl">
        <button
          onClick={onHome}
          className="mb-6 inline-flex items-center gap-1.5 font-retro text-[18px] uppercase tracking-wider text-retro-black/60 hover:text-retro-black"
        >
          ← Back
        </button>

        <div className="mb-8 text-center">
          <span className="eyebrow">
            <Icon name="eye" className="h-4 w-4" />
            PICK A LEASE
          </span>
          <h1 className="mt-4 font-pixel text-2xl uppercase leading-tight text-retro-black md:text-4xl">
            Try it on a real lease
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm font-bold leading-relaxed text-retro-black/70">
            Start with our annotated New York sample, or run a real, publicly published lease. Open
            any one to read it, then run it through RentCourt against New York law.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {/* Built-in annotated NYC sample */}
          <div className="comic-panel flex flex-col overflow-hidden border-retro-black">
            <button
              onClick={() => setOpen({ title: 'NYC sample lease', origin: 'Maple Apartments, Sara Doe', file: SAMPLE_FILE })}
              className="group relative block h-44 w-full overflow-hidden border-b-[3px] border-retro-black bg-retro-yellow/30"
              aria-label="Open NYC sample lease"
            >
              <object
                data={`${url(SAMPLE_FILE)}#toolbar=0&navpanes=0&view=FitH`}
                type="application/pdf"
                className="pointer-events-none h-[220px] w-full"
                aria-hidden="true"
              >
                <div className="flex h-full items-center justify-center font-retro text-[18px] uppercase text-retro-black/50">
                  NYC sample
                </div>
              </object>
              <span className="absolute right-2 top-2 border-2 border-retro-black bg-retro-black px-2 py-0.5 font-pixel text-[10px] uppercase text-retro-yellow shadow-pixel-small">
                Our sample
              </span>
            </button>
            <div className="flex flex-1 flex-col p-4">
              <h3 className="font-pixel text-[14px] uppercase leading-snug text-retro-black">
                NYC sample lease
              </h3>
              <p className="mt-1 font-retro text-[16px] uppercase tracking-wide text-retro-black/55">
                Maple Apartments, Sara Doe
              </p>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-retro-black/75">
                Our annotated New York lease with seven known traps. The fastest way to see a full
                report end to end.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={() => run('sample', onSample)}
                  disabled={busyId === 'sample'}
                  className="btn-pixel !px-3 !py-2 !text-[11px] disabled:opacity-60"
                >
                  {busyId === 'sample' ? 'Loading…' : 'Use this sample'}
                </button>
              </div>
            </div>
          </div>

          {/* Real leases */}
          {LEASE_EXAMPLES.map((ex: LeaseExample) => (
            <div key={ex.id} className="comic-panel flex flex-col overflow-hidden">
              <button
                onClick={() => setOpen(ex)}
                className="group relative block h-44 w-full overflow-hidden border-b-[3px] border-retro-black bg-retro-gray-light"
                aria-label={`Open ${ex.title}`}
              >
                <object
                  data={`${url(ex.file)}#toolbar=0&navpanes=0&view=FitH`}
                  type="application/pdf"
                  className="pointer-events-none h-[220px] w-full"
                  aria-hidden="true"
                >
                  <div className="flex h-full items-center justify-center font-retro text-[18px] uppercase text-retro-black/50">
                    {ex.title}
                  </div>
                </object>
                <span className="absolute right-2 top-2 border-2 border-retro-black bg-retro-red px-2 py-0.5 font-pixel text-[10px] uppercase text-retro-white shadow-pixel-small">
                  Illegal in NY
                </span>
                <span className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:bg-retro-black/40 group-hover:opacity-100">
                  <span className="inline-flex items-center gap-1.5 border-2 border-retro-white bg-retro-black px-3 py-1 font-pixel text-[11px] uppercase text-retro-white">
                    <Icon name="eye" className="h-3.5 w-3.5" />
                    Read it
                  </span>
                </span>
              </button>

              <div className="flex flex-1 flex-col p-4">
                <h3 className="font-pixel text-[14px] uppercase leading-snug text-retro-black">
                  {ex.title}
                </h3>
                <p className="mt-1 font-retro text-[16px] uppercase tracking-wide text-retro-black/55">
                  {ex.origin}
                </p>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-retro-black/75">{ex.blurb}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={() => run(ex.id, () => onUse(ex.file, ex.title))}
                    disabled={busyId === ex.id}
                    className="btn-pixel !px-3 !py-2 !text-[11px] disabled:opacity-60"
                  >
                    {busyId === ex.id ? 'Loading…' : 'Use this lease'}
                  </button>
                  <button
                    onClick={() => setOpen(ex)}
                    className="btn-pixel-ghost !px-3 !py-2 !text-[11px]"
                  >
                    View
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex flex-col bg-retro-black/80 p-3 md:p-6"
          onClick={() => setOpen(null)}
        >
          <div
            className="mx-auto flex h-full w-full max-w-4xl flex-col border-4 border-retro-black bg-retro-white shadow-pixel-large"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b-4 border-retro-black bg-retro-yellow px-4 py-2">
              <span className="inline-flex items-center gap-2 font-pixel text-[12px] uppercase">
                <Icon name="scale" className="h-4 w-4" />
                {open.title}
              </span>
              <button
                onClick={() => setOpen(null)}
                className="border-2 border-retro-black bg-retro-white px-2.5 py-1 font-pixel text-[11px] uppercase hover:bg-retro-black hover:text-retro-white"
              >
                Close
              </button>
            </div>
            <iframe
              title={open.title}
              src={`${url(open.file)}#view=FitH`}
              className="h-full w-full flex-1 bg-retro-gray-light"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 border-t-4 border-retro-black px-4 py-3">
              <span className="font-retro text-[16px] uppercase tracking-wide text-retro-black/60">
                {open.origin}
              </span>
              <button
                onClick={() => {
                  const o = open
                  setOpen(null)
                  if (o.file === SAMPLE_FILE) void run('sample', onSample)
                  else void run(o.file, () => onUse(o.file, o.title))
                }}
                className="btn-pixel !px-3.5 !py-2 !text-[11px]"
              >
                Use this lease
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
