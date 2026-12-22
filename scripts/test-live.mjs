import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";
const c = new ConvexHttpClient("https://expert-marten-823.convex.cloud");
const t0 = Date.now();
const leaseId = await c.mutation(api.leases.startSample, {});
console.log("leaseId", leaseId);
let lease;
for (let i = 0; i < 60; i++) {
  await new Promise(r => setTimeout(r, 1500));
  lease = await c.query(api.leases.get, { leaseId });
  if (i % 4 === 0) console.log("  status:", lease.status, "|", lease.statusMessage);
  if (lease.status === "done" || lease.status === "error") break;
}
console.log("FINAL", lease.status, lease.statusMessage, "in", Math.round((Date.now()-t0)/1000)+"s", "err:", lease.error ?? "");
const findings = await c.query(api.findings.listByLease, { leaseId });
console.log("findings:", findings.length);
for (const f of findings) console.log("  -", f.clauseNumber, f.title, "| engine:", f.engine, "| $", f.estimatedValueCents/100);
const clauses = await c.query(api.clauses.listByLease, { leaseId });
console.log("clauses:", clauses.length);
const letter = await c.query(api.letters.getByLease, { leaseId });
console.log("letter subject:", letter?.subject, "| body len:", letter?.body?.length);
const video = await c.query(api.videos.getByLease, { leaseId });
console.log("video:", JSON.stringify(video));
const rules = await c.query(api.rules.listByCity, { city: "new-york" });
console.log("rules fetchedAt/len:", rules.map(r => `${r.key}:${r.fetchedAt ?? "-"}:${(r.rawMarkdown ?? "").length}`).join(" | "));
const events = await c.query(api.events.listByLease, { leaseId });
console.log("events:"); for (const e of events) console.log("   ", e.step, "-", e.detail);

