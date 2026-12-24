import { useRef, useState } from 'react'
import { useAction, useMutation } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { Icon } from './Icon'

/**
 * Voice-note intake, shown BEFORE the analysis runs. What the tenant says here
 * (transcribed by AssemblyAI) is saved on the lease and feeds the judge and the
 * demand letter: reported issues ("no heat", "they kept my deposit") are matched
 * to the New York right they implicate. Recording is optional; the tenant can
 * analyze straight away.
 */
export default function Intake({
  leaseId,
  onStart,
}: {
  leaseId: string
  onStart: () => void
}) {
  const generateUploadUrl = useMutation(api.leases.generateUploadUrl)
  const transcribe = useAction(api.assemblyai.transcribeVoiceNote)
  const setStatement = useMutation(api.leases.setStatement)
  const beginAnalysis = useMutation(api.leases.beginAnalysis)

  const [recording, setRecording] = useState(false)
  const [busy, setBusy] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [transcript, setTranscript] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)

  const recRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const start = async () => {
    setErr(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const rec = new MediaRecorder(stream)
      chunksRef.current = []
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' })
        await handle(blob)
      }
      recRef.current = rec
      rec.start()
      setRecording(true)
      setSeconds(0)
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000)
    } catch (e: any) {
      setErr('Microphone: ' + (e?.message ?? String(e)))
    }
  }

  const stop = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    recRef.current?.stop()
    setRecording(false)
  }

  const handle = async (blob: Blob) => {
    setBusy(true)
    setErr(null)
    try {
      const uploadUrl = await generateUploadUrl({})
      const res = await fetch(uploadUrl, {
        method: 'POST',
        headers: { 'Content-Type': blob.type || 'audio/webm' },
        body: blob,
      })
      const { storageId } = await res.json()
      const out: any = await transcribe({ leaseId: leaseId as any, storageId })
      const text: string = out?.text ?? ''
      if (text) {
        await setStatement({ leaseId: leaseId as any, statement: text })
        setTranscript(text)
      } else {
        setErr(out?.reason ?? 'Could not transcribe that note. You can still analyze.')
      }
    } catch (e: any) {
      setErr('Upload: ' + (e?.message ?? String(e)))
    }
    setBusy(false)
  }

  const analyze = async () => {
    setStarting(true)
    try {
      await beginAnalysis({ leaseId: leaseId as any })
    } catch (e) {
      console.error('beginAnalysis failed', e)
    }
    onStart()
  }

  return (
    <main className="pixel-grid min-h-[calc(100vh-4rem)] px-4 py-10 md:px-8 md:py-14">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 text-center">
          <span className="eyebrow">
            <Icon name="mic" className="h-4 w-4" />
            BEFORE WE READ IT
          </span>
          <h1 className="mt-4 font-pixel text-2xl uppercase leading-tight text-retro-black md:text-4xl">
            Anything going on?
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm font-bold leading-relaxed text-retro-black/75">
            Tell us in 20 seconds what is happening: no heat, a deposit they kept, a landlord who lets
            himself in. We match what you say to your New York rights and put it in your report and
            letter. This is optional.
          </p>
        </div>

        <div className="comic-panel p-5 md:p-7">
          <div className="flex flex-wrap items-center gap-3">
            {!recording ? (
              <button
                onClick={start}
                disabled={busy || starting}
                className="btn-pixel !px-4 !py-2.5 !text-[12px]"
              >
                <Icon name={busy ? 'clock' : 'record'} className="h-4 w-4" />
                {busy ? 'Transcribing…' : transcript ? 'Record again' : 'Record voice note'}
              </button>
            ) : (
              <button
                onClick={stop}
                className="btn-pixel !px-4 !py-2.5 !text-[12px] !bg-retro-red !text-retro-white"
              >
                <Icon name="stop" className="h-4 w-4" />
                Stop · {seconds}s
              </button>
            )}

            <button
              onClick={analyze}
              disabled={busy || starting || recording}
              className="btn-pixel-ghost !px-4 !py-2.5 !text-[12px]"
            >
              {starting ? 'Starting…' : transcript ? 'Analyze my lease' : 'Skip, analyze now'}
            </button>
          </div>

          {err && (
            <p className="mt-3 font-retro text-[18px] uppercase tracking-wide text-retro-red">{err}</p>
          )}

          {transcript && (
            <div className="mt-5 border-t-2 border-retro-black/15 pt-4">
              <div className="font-retro text-[16px] uppercase tracking-wider text-retro-black/55">
                What we heard
              </div>
              <p className="mt-1 font-retro text-[20px] leading-snug text-retro-black">
                “{transcript}”
              </p>
              <p className="mt-2 font-retro text-[16px] uppercase tracking-wide text-retro-black/50">
                Saved. We will weigh this against New York law in your report.
              </p>
            </div>
          )}
        </div>

        <p className="mt-4 text-center font-retro text-[17px] uppercase tracking-wide text-retro-black/50">
          AssemblyAI transcribes your note · nothing is shared without you
        </p>
      </div>
    </main>
  )
}
