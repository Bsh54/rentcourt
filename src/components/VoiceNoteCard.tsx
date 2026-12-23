import { useRef, useState } from 'react'
import { useAction, useMutation, useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { Icon } from './Icon'

/**
 * AssemblyAI voice note. The tenant records their side of the story; the
 * audio goes to Convex storage, gets transcribed by AssemblyAI, and the
 * transcript shows up right here (and in the case file).
 */
export default function VoiceNoteCard({ leaseId }: { leaseId: string }) {
  const generateUploadUrl = useMutation(api.leases.generateUploadUrl)
  const transcribe = useAction(api.assemblyai.transcribeVoiceNote)
  const notes = useQuery(api.voiceNotes.listByLease, { leaseId: leaseId as any }) as
    | any[]
    | undefined

  const [recording, setRecording] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [seconds, setSeconds] = useState(0)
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
        const blob = new Blob(chunksRef.current, {
          type: rec.mimeType || 'audio/webm',
        })
        await upload(blob)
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

  const upload = async (blob: Blob) => {
    setBusy(true)
    try {
      const uploadUrl = await generateUploadUrl({})
      const res = await fetch(uploadUrl, {
        method: 'POST',
        headers: { 'Content-Type': blob.type || 'audio/webm' },
        body: blob,
      })
      const { storageId } = await res.json()
      await transcribe({ leaseId: leaseId as any, storageId })
    } catch (e: any) {
      setErr('Upload: ' + (e?.message ?? String(e)))
    }
    setBusy(false)
  }

  const latest = notes && notes.length ? notes[notes.length - 1] : null

  return (
    <div className="comic-panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-retro-black bg-retro-yellow px-4 py-2">
        <span className="inline-flex items-center gap-1.5 font-pixel text-[12px] uppercase">
          <Icon name="mic" className="h-4 w-4" />
          Your voice note
        </span>
        <span className="font-retro text-[17px] uppercase tracking-wide">
          AssemblyAI · talk to your case file
        </span>
      </div>

      <div className="bg-retro-white px-4 py-4">
        <p className="mb-3 font-retro text-[19px] leading-snug text-retro-black/80">
          Tell us what happened in 20 seconds. “My landlord kept my deposit…” We
          transcribe it and add it to the case file.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          {!recording ? (
              <button
                onClick={start}
                disabled={busy || !notes}
                className="btn-pixel !px-3.5 !py-2 !text-[11px]"
              >
                <Icon name={busy ? 'clock' : 'record'} className="h-3.5 w-3.5" />
                {busy ? 'Transcribing…' : 'Record voice note'}
              </button>
          ) : (
              <button
                onClick={stop}
                className="btn-pixel !px-3.5 !py-2 !text-[11px] !bg-retro-red !text-retro-white"
              >
                <Icon name="stop" className="h-3.5 w-3.5" />
                Stop · {seconds}s
              </button>
          )}
          {err && (
            <span className="font-retro text-[17px] uppercase tracking-wide text-retro-red">
              {err}
            </span>
          )}
        </div>

        {latest && (
          <div className="mt-4 border-t-2 border-retro-black/15 pt-3">
            <div className="font-retro text-[16px] uppercase tracking-wider text-retro-black/55">
              Latest note · {latest.status}
            </div>
            {latest.transcript ? (
              <p className="mt-1 font-retro text-[19px] leading-snug text-retro-black">
                “{latest.transcript}”
              </p>
            ) : latest.status === 'error' ? (
              <p className="mt-1 font-retro text-[18px] leading-snug text-retro-black/60">
                {latest.error ?? 'Transcription failed'}
              </p>
            ) : (
              <p className="mt-1 font-retro text-[18px] text-retro-black/60">
                Transcribing with AssemblyAI…
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
