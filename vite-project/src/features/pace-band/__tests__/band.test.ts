import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  BAND_WIDTH_MM,
  MAX_WRIST_MM,
  MIN_WRIST_MM,
  RACES,
  buildBand,
  buildSplits,
  splitsFor,
  formatClock,
  isValidGoal,
  textEm,
} from "../band-math";
import { buildBandPdf, guessPaper } from "../band-pdf";
import { ellipseByArc } from "../wrist-scene";
import type { RaceId, SplitId } from "../types";

const times = (race: RaceId, goal: number, split: SplitId) =>
  Object.fromEntries(buildSplits(race, goal, split).map((s) => [s.label, formatClock(s.seconds)]));

describe("splits", () => {
  // Worked out by hand: 14400 s x distance / 42.195 km.
  it("matches a 4:00:00 marathon pace chart", () => {
    expect(times("marathon", 14400, "5km")).toEqual({
      "5": "28:26", "10": "56:53", "15": "1:25:19", "20": "1:53:45", Half: "2:00:00",
      "25": "2:22:12", "30": "2:50:38", "35": "3:19:05", "40": "3:47:31",
    });
    const miles = times("marathon", 14400, "mi");
    expect(miles["1"]).toBe("9:09");
    expect(miles["26"]).toBe("3:58:00");
  });

  it.each([
    ["marathon", "mi", 27], ["marathon", "km", 43], ["marathon", "5km", 9], ["marathon", "5mi", 6], ["marathon", "10km", 5],
    ["half", "mi", 13], ["half", "km", 21], ["half", "5km", 4],
    ["10k", "mi", 6], ["10k", "km", 9], ["10k", "5km", 1],
  ] as const)("prints every split of %s by %s, in order", (race, split, count) => {
    const splits = buildSplits(race, RACES[race].defaultSeconds, split);
    expect(splits).toHaveLength(count);
    splits.slice(1).forEach((s, i) => expect(s.seconds).toBeGreaterThan(splits[i].seconds));
    expect(splits.at(-1)!.seconds).toBeLessThan(RACES[race].defaultSeconds);
  });

  it("rounds the half of an odd goal up", () => {
    for (let goal = 14401; goal < 18000; goal += 2)
      expect(times("marathon", goal, "5km").Half).toBe(formatClock((goal + 1) / 2));
  });

  it("rejects impossible goals", () => {
    expect(isValidGoal("marathon", 14400)).toBe(true);
    expect(isValidGoal("marathon", 0)).toBe(false);
    expect(isValidGoal("marathon", 3600)).toBe(false);
    expect(isValidGoal("marathon", 36000)).toBe(false);
  });
});

it("does not offer a split as long as the race", () => {
  expect(splitsFor("10k")).not.toContain("10km");
  expect(splitsFor("half")).toContain("10km");
});

describe("band layout", () => {
  it("is the wrist plus slack and overlap", () => {
    const band = buildBand({ race: "marathon", goalSeconds: 14400, split: "mi", wristMm: 170 });
    expect(band).toMatchObject({ loopMm: 175, lengthMm: 200, widthMm: 40 });
  });

  it("keeps all text inside the band, readable, and apart, for every option", () => {
    for (const race of Object.keys(RACES) as RaceId[])
      for (const split of splitsFor(race))
        for (let wristMm = MIN_WRIST_MM; wristMm <= MAX_WRIST_MM; wristMm += 5) {
          const goalSeconds = race === "10k" ? 11999 : 35999;
          const band = buildBand({ race, goalSeconds, split, wristMm });
          const texts = band.shapes.filter((s) => s.kind === "text");
          for (const t of texts) {
            expect(t.size).toBeGreaterThan(2.8); // 8 pt
            expect(t.x).toBeGreaterThanOrEqual(0);
            expect(t.x + textEm(t.text) * t.size).toBeLessThanOrEqual(BAND_WIDTH_MM);
          }
          for (const a of texts)
            for (const b of texts)
              if (a !== b && a.y === b.y && a.x < b.x)
                expect(a.x + textEm(a.text) * a.size).toBeLessThan(b.x);
          const printed = texts.filter((t) => t.text !== "Overlap");
          expect(Math.max(...printed.map((t) => t.y))).toBeLessThan(band.loopMm);
        }
  });
});

describe("PDF", () => {
  const band = buildBand({ race: "marathon", goalSeconds: 14400, split: "km", wristMm: 130 });

  it("draws the cut line at real size and asks for no scaling", () => {
    const pdf = buildBandPdf(band, "letter");
    const [, w, h] = pdf.match(/ ([\d.]+) ([\d.]+) re S/)!;
    expect((Number(w) / 72) * 25.4).toBeCloseTo(40, 2);
    expect((Number(h) / 72) * 25.4).toBeCloseTo(160, 2);
    expect(pdf).toContain("/PrintScaling /None");
  });

  it("is ASCII with a correct cross-reference table", () => {
    const pdf = buildBandPdf(band, "a4");
    expect([...pdf].every((c) => c.charCodeAt(0) < 128)).toBe(true);
    [...pdf.matchAll(/^(\d{10}) 00000 n /gm)].forEach(([, offset], i) =>
      expect(pdf.slice(Number(offset))).toMatch(new RegExp(`^${i + 1} 0 obj`))
    );
  });

  it("picks the paper for the region", () => {
    expect(guessPaper("America/Toronto")).toBe("letter");
    expect(guessPaper("Europe/Berlin")).toBe("a4");
  });
});

it("draws the 3D wrist at its real circumference", () => {
  const { half, angleAt } = ellipseByArc(170);
  // Ramanujan's approximation, independent of the arc-length table.
  const { y: a, z: b } = half;
  expect(Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)))).toBeCloseTo(170, 1);
  expect(angleAt(85)).toBeCloseTo(Math.PI, 5);
});

it.each([MIN_WRIST_MM, 170, MAX_WRIST_MM])("keeps the skin inside the band on a %i mm wrist", (wristMm) => {
  const file = readFileSync(new URL("../assets/arm.bin", import.meta.url));
  const band = ellipseByArc(buildBand({ race: "marathon", goalSeconds: 14400, split: "mi", wristMm }).loopMm).half;
  // The mesh is a 170 mm wrist in hundredths of a millimetre.
  const scale = wristMm / 170 / 100;
  let checked = 0;
  for (let i = 0; i < file.readUInt32LE(0); i++) {
    const at = 8 + i * 16;
    if (Math.abs(file.readInt16LE(at) / 100) > 20) continue;
    checked++;
    const y = file.readInt16LE(at + 2) * scale;
    const z = file.readInt16LE(at + 4) * scale;
    expect(Math.hypot(y / band.y, z / band.z)).toBeLessThan(1);
  }
  expect(checked).toBeGreaterThan(100);
});
