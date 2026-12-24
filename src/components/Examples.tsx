import { useState } from 'react'
import { LEASE_EXAMPLES, type LeaseExample } from '../data/examples'
import { Icon } from './Icon'

/**
 * "Try it on a real lease" gallery. Each card is a real, publicly published
 * lease document (hosted under /samples/examples/). Click the page to read the
 * whole PDF in a large view; "Use this as example" runs the real analysis on it.
 */
export default function Examples({ onUse }: { onUse?: (file: string, title: string) => void }) {
  const base = import.meta.env.BASE_URL || '/'
  const url = (f: string) => `${base}${f}`
  const [open, setOpen] = useState<LeaseExample | null>(null)
  const [usingId, setUsingId] = useState<string | null>(null)

  const use = async (ex: LeaseExample) => {
    if (!onUse) return
    setUsingId(ex.id)
    try {
      await onUse(ex.file, ex.title)
    } finally {
      setUsingId(null)
    }
  }

  return (
    <section className="border-y-4 border-retro-black bg-retro-white px-4 py-16 md:px-8 md:py-20">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <span className="eyebrow">TRY A REAL LEASE</span>
          <h2 className="font-pixel text-2xl uppercase text-retro-black md:text-4xl">
            Real leases, checked against New York law
          </h2>
          <p className="max-w-2xl text-sm font-bold text-retro-black/70">
            These are real, publicly published leases (state Realtor forms). Open one to read it,
            then run it through RentCourt to see every clause that would be illegal in New York.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {LEASE_EXAMPLES.map((ex) => (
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
                <span className="absolute inset-0 flex items-center justify-center bg-retro-black/0 opacity-0 transition-opacity group-hover:bg-retro-black/40 group-hover:opacity-100">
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
                    onClick={() => use(ex)}
                    disabled={usingId === ex.id}
                    className="btn-pixel !px-3 !py-2 !text-[11px] disabled:opacity-60"
                  >
                    {usingId === ex.id ? 'Loading…' : 'Use this as example'}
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
                <span className="border-2 border-retro-black bg-retro-red px-2 py-0.5 text-[9px] text-retro-white">
                  Breaks NY law
                </span>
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
                  const ex = open
                  setOpen(null)
                  void use(ex)
                }}
                className="btn-pixel !px-3.5 !py-2 !text-[11px]"
              >
                Use this as example
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
