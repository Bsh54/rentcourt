import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import Report from "./Report";
import VoiceNoteCard from "./VoiceNoteCard";
import { buildReportData } from "../lib/reportData";

export default function LiveReport({
  leaseId,
  onRestart,
}: {
  leaseId: string;
  onRestart: () => void;
}) {
  const args = { leaseId: leaseId as any };
  const lease = useQuery(api.leases.get, args);
  const findings = useQuery(api.findings.listByLease, args);
  const clauses = useQuery(api.clauses.listByLease, args);
  const letter = useQuery(api.letters.getByLease, args);
  const video = useQuery(api.videos.getByLease, args);
  const landlordCheck = useQuery(api.landlordChecks.getByLease, args);
  const hpdCheck = useQuery(api.hpdChecks.getByLease, args);
  const memory = useQuery(api.memories.getByLease, args);
  const voiceNotes = useQuery(api.voiceNotes.listByLease, args);
  const delivery = useQuery(api.letterDeliveries.getByLease, args);

  if (!lease || !findings || !clauses) {
    return (
      <main className="pixel-grid min-h-[60vh] px-4 py-16">
        <p className="mx-auto max-w-md text-center font-retro text-[22px] uppercase tracking-wide text-retro-black/60">
          Loading your report…
        </p>
      </main>
    );
  }

  return (
    <Report
      data={buildReportData(
        lease,
        findings,
        clauses,
        letter,
        video,
        landlordCheck,
        memory,
        voiceNotes ?? [],
        hpdCheck,
        delivery,
      )}
      onRestart={onRestart}
      extra={<VoiceNoteCard leaseId={leaseId} />}
    />
  );
}
