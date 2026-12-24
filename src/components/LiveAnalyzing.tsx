import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import Analyzing, { type PipelineStep } from "./Analyzing";

const STAGE: Record<string, number> = {
  uploaded: 0,
  extracting: 1,
  clauses: 2,
  comparing: 3,
  letter: 4,
  done: 6,
  error: 2,
};

const LABELS = [
  "Reading your lease",
  "Fetching New York law",
  "Reading every clause",
  "Checking against NY rules",
  "Writing your letter",
  "Rendering your video",
];

const money = (cents: number) => "$" + Math.round(cents / 100).toLocaleString("en-US");

export default function LiveAnalyzing({
  leaseId,
  onDone,
}: {
  leaseId: string;
  onDone: () => void;
}) {
  const args = { leaseId: leaseId as any };
  const lease = useQuery(api.leases.get, args);
  const clauses = useQuery(api.clauses.listByLease, args);
  const findings = useQuery(api.findings.listByLease, args);
  const letter = useQuery(api.letters.getByLease, args);
  const video = useQuery(api.videos.getByLease, args);

  if (!lease) return null;

  const stage = STAGE[lease.status] ?? 0;
  const total = (findings ?? []).reduce((s, f: any) => s + (f.estimatedValueCents ?? 0), 0);

  const details = [
    `${lease.filename}${lease.pageCount ? ` · ${lease.pageCount} pages` : ""}`,
    "nysenate.gov · GOL § 7-108 · RPL § 238-a · RPL § 235-b",
    clauses ? `${clauses.length} clauses found` : "splitting the lease into clauses…",
    findings
      ? `${findings.length} violations · ${money(total)} recoverable`
      : "comparing clauses to NY rules…",
    letter ? "demand-letter ready to send" : "waiting for findings…",
    video?.status === "ready"
      ? "narrated recap ready"
      : video?.status === "processing"
        ? "preparing your recap · 30s summary"
        : "narrated recap · 30s summary",
  ];

  const steps: PipelineStep[] = LABELS.map((label, i) => ({
    label,
    detail: details[i],
    state: i < stage ? "done" : i === stage ? "running" : "pending",
  }));

  const subtitle = [lease.tenantName, lease.buildingName].filter(Boolean).join(" · ");

  return (
    <Analyzing
      steps={steps}
      progress={stage >= 6 ? 100 : Math.round((stage / 6) * 100)}
      filename={lease.filename}
      subtitle={subtitle || "reading…"}
      done={lease.status === "done"}
      onDone={onDone}
    />
  );
}
