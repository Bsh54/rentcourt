import { readFileSync } from "node:fs";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";

// Usage: node scripts/test-voice.mjs [audio-file]
// Without a file, uploads a silent WAV (transcription check only).
const c = new ConvexHttpClient("https://expert-marten-823.convex.cloud");
const lease = await c.query(api.leases.latest, {});
const leaseId = lease._id;

let body;
let contentType = "audio/wav";
const file = process.argv[2];
if (file) {
  body = readFileSync(file);
  if (file.endsWith(".mp3")) contentType = "audio/mpeg";
  else if (file.endsWith(".webm")) contentType = "audio/webm";
} else {
  const n = 16000;
  body = Buffer.alloc(44 + n);
  body.write("RIFF", 0);
  body.writeUInt32LE(36 + n, 4);
  body.write("WAVE", 8);
  body.write("fmt ", 12);
  body.writeUInt32LE(16, 16);
  body.writeUInt16LE(1, 20);
  body.writeUInt16LE(1, 22);
  body.writeUInt32LE(16000, 24);
  body.writeUInt32LE(16000, 28);
  body.writeUInt16LE(1, 32);
  body.writeUInt16LE(8, 34);
  body.write("data", 36);
  body.writeUInt32LE(n, 40);
  body.fill(128, 44);
}

const uploadUrl = await c.mutation(api.leases.generateUploadUrl, {});
const res = await fetch(uploadUrl, { method: "POST", headers: { "Content-Type": contentType }, body });
const { storageId } = await res.json();
console.log("leaseId", leaseId, "storageId", storageId);
const r = await c.action(api.assemblyai.transcribeVoiceNote, { leaseId, storageId });
console.log("transcribe result:", JSON.stringify(r));
const notes = await c.query(api.voiceNotes.listByLease, { leaseId });
console.log("voiceNotes:", JSON.stringify(notes.map((n) => ({ status: n.status, error: n.error, transcript: n.transcript, url: !!n.audioUrl }))));
