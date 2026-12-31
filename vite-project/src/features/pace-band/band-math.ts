import { HALF_MARATHON_KM, KM_PER_MILE, MARATHON_KM } from "../../lib/units";
import type { Band, RaceId, Shape, Split, SplitId } from "./types";

export const RACES: Record<RaceId, { label: string; km: number; defaultSeconds: number }> = {
  marathon: { label: "Marathon", km: MARATHON_KM, defaultSeconds: 4 * 3600 },
  half: { label: "Half", km: HALF_MARATHON_KM, defaultSeconds: 2 * 3600 },
  "10k": { label: "10K", km: 10, defaultSeconds: 55 * 60 },
};

export const SPLITS: Record<SplitId, { label: string; km: number }> = {
  mi: { label: "Mile", km: KM_PER_MILE },
  km: { label: "Km", km: 1 },
  "5km": { label: "5 km", km: 5 },
};

// Wrist size. The longest band (225 + 25 mm) still fits a Letter page.
export const MIN_WRIST_MM = 130;
export const MAX_WRIST_MM = 220;
export const DEFAULT_WRIST_MM = 170;

export const BAND_WIDTH_MM = 40;
/** Room between paper and skin, so the band can turn but not slide off. */
export const SLACK_MM = 5;
/** Blank end that goes under the start of the band and holds the tape. */
export const OVERLAP_MM = 25;

const HEADER_MM = 9;
const FINISH_MM = 10;
const PADDING_MM = 2.5;
const COLUMN_GAP_MM = 3;
const MAX_ROW_MM = 8;
/** Below this row height the text is too small to read on the run. */
const MIN_SINGLE_COLUMN_ROW_MM = 4.2;

export function formatClock(totalSeconds: number): string {
  const t = Math.round(totalSeconds);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const ss = String(t % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

/** Faster than any world record, or slower than a very slow walk. */
export function goalError(race: RaceId, seconds: number): string | null {
  const pace = seconds / RACES[race].km;
  if (!Number.isFinite(pace) || seconds <= 0) return "Enter a goal time.";
  if (pace < 150) return "This time is too fast. Check the hours and minutes.";
  if (pace > 1200 || seconds >= 36000) return "This time is too slow. Check the hours and minutes.";
  return null;
}

/** Even-pace splits before the finish. */
export function buildSplits(race: RaceId, goalSeconds: number, split: SplitId): Split[] {
  const { km: raceKm } = RACES[race];
  const step = SPLITS[split].km;
  const unitsPerStep = split === "5km" ? 5 : 1;
  const at = (km: number) => (goalSeconds * km) / raceKm;

  const points: { km: number; label: string; shaded: boolean }[] = [];
  for (let i = 1; i * step < raceKm - 0.01; i++) {
    const n = i * unitsPerStep;
    points.push({ km: i * step, label: String(n), shaded: unitsPerStep === 1 && n % 5 === 0 });
  }
  if (race === "marathon") {
    points.push({ km: HALF_MARATHON_KM, label: "Half", shaded: false });
    points.sort((a, b) => a.km - b.km);
  }
  return points.map(({ km, label, shaded }) => ({ label, shaded, seconds: at(km) }));
}

// Helvetica-Bold advance widths (1/1000 em) for every character on the band.
const GLYPHS: Record<string, number> = {
  ":": 333, "/": 278, " ": 278, "½": 834,
  F: 611, H: 722, O: 778, P: 667,
  a: 556, c: 556, e: 556, f: 333, h: 611, i: 278, k: 556, l: 278,
  m: 889, n: 611, p: 611, r: 389, s: 556, v: 556,
};
export function textEm(text: string): number {
  return [...text].reduce((sum, c) => sum + (/\d/.test(c) ? 556 : GLYPHS[c]), 0) / 1000;
}

const CAP_HEIGHT_EM = 0.718;

export function buildBand(input: {
  race: RaceId;
  goalSeconds: number;
  split: SplitId;
  wristMm: number;
}): Band {
  const { race, goalSeconds, split, wristMm } = input;
  const loopMm = wristMm + SLACK_MM;
  const splits = buildSplits(race, goalSeconds, split);

  const space = loopMm - HEADER_MM - FINISH_MM;
  const columns = space / splits.length < MIN_SINGLE_COLUMN_ROW_MM ? 2 : 1;
  const rowsPerColumn = Math.ceil(splits.length / columns);
  const rowMm = Math.min(MAX_ROW_MM, space / rowsPerColumn);
  const columnMm = (BAND_WIDTH_MM - (columns - 1) * COLUMN_GAP_MM) / columns;
  const innerMm = columnMm - 2 * (columns === 1 ? PADDING_MM : 1.5);
  const rows = splits.map((s) => ({
    ...s,
    label: columns === 2 && s.label === "Half" ? "½" : s.label,
    time: formatClock(s.seconds),
  }));
  const widestEm = Math.max(...rows.map((r) => textEm(r.label) + 0.4 + textEm(r.time)));
  const rowFont = Math.min(rowMm * 0.85, innerMm / widestEm);

  const shapes: Shape[] = [];
  const line = (x: number, y: number, w: number, h: number, size: number, gray: number, left: string, right: string) => {
    const baseline = y + h / 2 + (CAP_HEIGHT_EM * size) / 2;
    shapes.push(
      { kind: "text", x, y: baseline, size, gray, text: left },
      { kind: "text", x: x + w - textEm(right) * size, y: baseline, size, gray, text: right }
    );
  };
  const bar = (y: number, h: number, left: string, right: string) => {
    shapes.push({ kind: "rect", x: 0, y, w: BAND_WIDTH_MM, h, gray: 0 });
    const w = BAND_WIDTH_MM - 2 * PADDING_MM;
    const size = Math.min(5, w / (textEm(left) + 0.5 + textEm(right)));
    line(PADDING_MM, y, w, h, size, 1, left, right);
  };

  // Short races do not fill the loop: centre them opposite the taped seam.
  const top = (space - rowsPerColumn * rowMm) / 2;
  const paceUnit = split === "mi" ? "mi" : "km";
  const pace = (goalSeconds * SPLITS[paceUnit].km) / RACES[race].km;
  bar(top, HEADER_MM, "Pace", `${formatClock(pace)} /${paceUnit}`);

  rows.forEach((r, i) => {
    const column = Math.floor(i / rowsPerColumn);
    const x = column * (columnMm + COLUMN_GAP_MM);
    const y = top + HEADER_MM + (i % rowsPerColumn) * rowMm;
    if (r.shaded) shapes.push({ kind: "rect", x, y, w: columnMm, h: rowMm, gray: 0.86 });
    line(x + (columnMm - innerMm) / 2, y, innerMm, rowMm, rowFont, 0, r.label, r.time);
  });
  bar(top + HEADER_MM + rowsPerColumn * rowMm, FINISH_MM, "Finish", formatClock(goalSeconds));

  const overlap = "Overlap";
  shapes.push(
    { kind: "rect", x: 0, y: loopMm, w: BAND_WIDTH_MM, h: 0.2, gray: 0.6 },
    {
      kind: "text",
      x: (BAND_WIDTH_MM - textEm(overlap) * 4) / 2,
      y: loopMm + OVERLAP_MM / 2 + 1.4,
      size: 4,
      gray: 0.5,
      text: overlap,
    }
  );

  return { widthMm: BAND_WIDTH_MM, lengthMm: loopMm + OVERLAP_MM, loopMm, wristMm, shapes };
}
