import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";
const c = new ConvexHttpClient("https://expert-marten-823.convex.cloud");
const leaseId = await c.mutation(api.leases.startSample, {});
let lease;
for (let i = 0; i < 60; i++) {
  await new Promise(r => setTimeout(r, 1500));
  lease = await c.query(api.leases.get, { leaseId });
  if (lease.status === "done" || lease.status === "error") break;
}
console.log("lease:", lease.status, "|", lease.statusMessage);
await new Promise(r => setTimeout(r, 4000));
const check = await c.query(api.landlordChecks.getByLease, { leaseId });
console.log("landlordCheck:", JSON.stringify(check));
const mem = await c.query(api.memories.getByLease, { leaseId });
console.log("memory:", JSON.stringify(mem));
const notes = await c.query(api.voiceNotes.listByLease, { leaseId });
console.log("voiceNotes:", JSON.stringify(notes));
const delivery = await c.query(api.letterDeliveries.getByLease, { leaseId });
console.log("delivery:", JSON.stringify(delivery));
const hpd = await c.query(api.hpdChecks.getByLease, { leaseId });
console.log("hpd:", JSON.stringify(hpd));
