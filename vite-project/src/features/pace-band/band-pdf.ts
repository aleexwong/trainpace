/**
 * The band as a one-page PDF at real size.
 *
 * Browsers scale HTML when they print it, and phones do so without asking. A
 * PDF fixes the page size, and /PrintScaling /None asks the print dialog to
 * start at 100%. Only lines, boxes and built-in Helvetica are needed, so this
 * writes the file directly instead of adding a PDF library.
 */
import type { Band } from "./types";

export type Paper = "letter" | "a4";

const PAPER_MM: Record<Paper, [number, number]> = { letter: [215.9, 279.4], a4: [210, 297] };
const PT = 72 / 25.4;

/** Most of the Americas print on Letter; everyone else on A4. */
export function guessPaper(
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ""
): Paper {
  return /^(America|US|Canada)\/|^Pacific\/Honolulu$/.test(timeZone) ? "letter" : "a4";
}

const n = (v: number) => String(Number(v.toFixed(3)));
const escapeText = (s: string) => s.replace(/[\\()]/g, "\\$&").replace(/½/g, "\\275");

export function buildBandPdf(band: Band, paper: Paper): string {
  const [pageW, pageH] = PAPER_MM[paper];
  const left = 25;
  const top = (pageH - band.lengthMm) / 2;
  const X = (mm: number) => n(mm * PT);
  const Y = (mm: number) => n((pageH - mm) * PT);

  const out: string[] = [];
  const rect = (x: number, y: number, w: number, h: number) => `${X(x)} ${Y(y + h)} ${X(w)} ${X(h)} re`;
  const text = (x: number, y: number, sizeMm: number, gray: number, s: string, font = "F1") =>
    out.push(`BT ${gray} g /${font} ${X(sizeMm)} Tf ${X(x)} ${Y(y)} Td (${escapeText(s)}) Tj ET`);

  for (const s of band.shapes) {
    if (s.kind === "rect") out.push(`${s.gray} g ${rect(left + s.x, top + s.y, s.w, s.h)} f`);
    else text(left + s.x, top + s.y, s.size, s.gray, s.text);
  }
  // Cut line, on the band's exact edge.
  out.push(`0.4 G 0.5 w [4 3] 0 d ${rect(left, top, band.widthMm, band.lengthMm)} S [] 0 d`);

  const noteX = left + band.widthMm + 20;
  const steps = [
    "1. Print at 100% (Actual size).",
    `2. Check that the line below is ${paper === "letter" ? "2 inches" : "5 cm"} long.`,
    "3. Cut along the dashed line.",
    "4. Cover both sides with clear tape.",
    "5. Wrap it around your wrist, slide the",
    "    blank end under, and tape it.",
  ];
  steps.forEach((s, i) => text(noteX, top + 8 + i * 7, 4.2, 0, s, "F2"));

  const rulerY = top + 58;
  const rulerMm = paper === "letter" ? 50.8 : 50;
  const seg = (x1: number, y1: number, x2: number, y2: number) =>
    `${X(x1)} ${Y(y1)} m ${X(x2)} ${Y(y2)} l S`;
  out.push(
    "0 G 0.75 w",
    seg(noteX, rulerY, noteX + rulerMm, rulerY),
    seg(noteX, rulerY - 2, noteX, rulerY + 2),
    seg(noteX + rulerMm, rulerY - 2, noteX + rulerMm, rulerY + 2)
  );

  const content = out.join("\n");
  const font = (name: string) =>
    `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${X(pageW)} ${X(pageH)}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>`,
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    font("Helvetica-Bold"),
    font("Helvetica"),
  ];

  // Everything is ASCII, so string length equals byte length.
  let pdf = "%PDF-1.6\n";
  const offsets = objects.map((body, i) => {
    const at = pdf.length;
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return pdf;
}
