import { describe, it, expect } from "vitest";
import { minettiCostMultiplier, toTerrainSegments } from "../utils";
import { computeTotalTime } from "@/utils/difficulty";
import type { Segment } from "@/types/elevation";

// Shape of the recorded API response for a dead-flat 1.24 km GPX: the last
// split carried ×1.362 fatigue, "high" energy and "moderate" difficulty.
const seg = (o: Partial<Segment>): Segment => ({
  type: "flat",
  startDistance: 0,
  endDistance: 1,
  startElevation: 10,
  endElevation: 10,
  grade: 0,
  length: 1,
  energyRating: "low",
  pacingAdvice: "",
  estimatedTimeMultiplier: 1,
  challengeRating: "easy",
  racePosition: "early",
  ...o,
});

const flatRoute = [
  seg({ length: 1, estimatedTimeMultiplier: 1.031 }),
  seg({
    startDistance: 1,
    endDistance: 1.24,
    length: 0.24,
    estimatedTimeMultiplier: 1.362,
    energyRating: "high",
    challengeRating: "moderate",
    racePosition: "late",
  }),
];

describe("terrain-only pacing", () => {
  it("0% grade is exactly 1.0 and grade still matters", () => {
    expect(minettiCostMultiplier(0)).toBe(1);
    expect(minettiCostMultiplier(5)).toBeGreaterThan(1.2);
    expect(minettiCostMultiplier(-5)).toBeLessThan(1);
  });

  it("a flat 1.24 km route plays at base pace at any base pace", () => {
    const t = toTerrainSegments(flatRoute);
    for (const base of [4, 5, 6.5]) {
      const total = computeTotalTime(t, base);
      expect(total).toBeCloseTo(base * 1.24, 9);
      expect(total / 1.24 / base).toBeCloseTo(1, 9); // 0% vs flat
    }
    // 5:00/km: tail ≈ 1:12, total ≈ 6:12
    expect(t[1].length * 5 * t[1].estimatedTimeMultiplier).toBeCloseTo(1.2, 9);
    expect(computeTotalTime(t, 5)).toBeCloseTo(6.2, 9);
  });

  it("drops position-only effort labels on flat splits, keeps the phase", () => {
    const t = toTerrainSegments(flatRoute);
    expect(t[1].energyRating).toBe("low");
    expect(t[1].challengeRating).toBe("easy");
    expect(t[1].racePosition).toBe("late");
    expect(t[1].phaseAdjustedMultiplier).toBe(1.362);
  });

  it("zero-length splits add no time and no NaN", () => {
    const t = toTerrainSegments([...flatRoute, seg({ length: 0 })]);
    expect(Number.isFinite(computeTotalTime(t, 5))).toBe(true);
    expect(computeTotalTime(t, 5)).toBeCloseTo(6.2, 9);
  });

  it("a climb costs more than flat, distance-weighted", () => {
    const t = toTerrainSegments([seg({ length: 1 }), seg({ type: "uphill", grade: 6, length: 0.5 })]);
    const total = computeTotalTime(t, 5);
    expect(total).toBeCloseTo(5 + 0.5 * 5 * minettiCostMultiplier(6), 9);
    expect(total / 1.5 / 5).toBeGreaterThan(1.05);
  });
});
