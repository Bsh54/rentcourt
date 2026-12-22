import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";
const c = new ConvexHttpClient("https://expert-marten-823.convex.cloud");
const lease = await c.query(api.leases.latest, {});
const leaseId = lease._id;
// tiny silent wav
const n = 16000; const buf = Buffer.alloc(44 + n);
buf.write("RIFF",0); buf.writeUInt32LE(36+n,4); buf.write("WAVE",8); buf.write("fmt ",12);
buf.writeUInt32LE(16,16); buf.writeUInt16LE(1,20); buf.writeUInt16LE(1,22); buf.writeUInt32LE(16000,24);
buf.writeUInt32LE(16000,28); buf.writeUInt16LE(1,32); buf.writeUInt16LE(8,34); buf.write("data",36); buf.writeUInt32LE(n,40); buf.fill(128,44);
const uploadUrl = await c.mutation(api.leases.generateUploadUrl, {});
const res = await fetch(uploadUrl, { method: "POST", headers: { "Content-Type": "audio/wav" }, body: buf });
const { storageId } = await res.json();
console.log("storageId", storageId);
const r = await c.action(api.assemblyai.transcribeVoiceNote, { leaseId, storageId });
console.log("transcribe result:", JSON.stringify(r));
const notes = await c.query(api.voiceNotes.listByLease, { leaseId });
console.log("voiceNotes:", JSON.stringify(notes.map(n => ({ status: n.status, error: n.error, url: !!n.audioUrl }))));
