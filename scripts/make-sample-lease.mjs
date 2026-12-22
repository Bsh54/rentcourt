// Generates public/samples/nyc-sample-lease.pdf from convex/judge.ts SAMPLE_LEASE_TEXT.
// Run: node scripts/make-sample-lease.mjs
import fs from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";

const root = path.resolve(import.meta.dirname, "..");
const src = fs.readFileSync(path.join(root, "convex/judge.ts"), "utf8");
const m = src.match(/export const SAMPLE_LEASE_TEXT = `([\s\S]*?)`;/);
if (!m) throw new Error("SAMPLE_LEASE_TEXT not found in convex/judge.ts");
const text = m[1];

const headerLines = text.split("\n").slice(0, 4);
const clauses = text.match(/^\d{1,2}\..*$/gm) ?? [];

const outDir = path.join(root, "public/samples");
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, "nyc-sample-lease.pdf");

const doc = new PDFDocument({ size: "LETTER", margin: 64, bufferPages: true });
const stream = fs.createWriteStream(outFile);
doc.pipe(stream);

const FONT = "Times-Roman";
const BOLD = "Times-Bold";

// Cover
doc.font(BOLD).fontSize(20).text("RESIDENTIAL LEASE AGREEMENT", { align: "center" });
doc.moveDown(0.5);
doc.font(FONT).fontSize(12).text("Maple Apartments — 128 Maple Street, Brooklyn, NY 11201", { align: "center" });
doc.moveDown(2);
doc.font(FONT).fontSize(11).text(headerLines.join("\n"), { lineGap: 8 });

let page = 1;
const header = () => {
  doc.font(FONT).fontSize(9).fillColor("#555")
    .text(`Maple Apartments Lease — page ${page}`, 64, 22, { width: 468, align: "right" });
  doc.fillColor("#000");
};

let onPage = 0;
for (const clause of clauses) {
  if (onPage === 0) {
    if (page > 1) { doc.addPage(); }
    page++;
    header();
    doc.y = 64;
  }
  doc.font(FONT).fontSize(11).text(clause, { lineGap: 6 });
  doc.moveDown(0.6);
  onPage++;
  if (onPage >= 3) onPage = 0; // 3 clauses per page → 6 pages of clauses + cover
}

doc.end();
stream.on("finish", () => {
  console.log("wrote", outFile, fs.statSync(outFile).size, "bytes");
});
