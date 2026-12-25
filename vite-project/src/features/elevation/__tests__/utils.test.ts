import { describe, expect, it } from "vitest";
import {
  computeCumulativeGain,
  formatSplitKm,
  profileGainLoss,
  terrainDistances,
} from "../utils";

describe("formatSplitKm", () => {
  it("keeps half-km boundaries distinct", () => {
    const labels = [
      [0, 0.5],
      [0.5, 1],
      [1, 1.5],
    ].map(([a, b]) => `${formatSplitKm(a)}–${formatSplitKm(b)}`);
    expect(labels).toEqual(["0–0.5", "0.5–1", "1–1.5"]);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("shows a short final split at its real end", () => {
    expect(formatSplitKm(3.41)).toBe("3.41");
    expect(formatSplitKm(3.4099999)).toBe("3.41");
  });
});

describe("terrainDistances", () => {
  it("sums to the route distance when the last split is short", () => {
    const segments = [
      { startDistance: 0, endDistance: 0.5, type: "flat" as const },
      { startDistance: 0.5, endDistance: 1, type: "uphill" as const },
      { startDistance: 1, endDistance: 1.5, type: "uphill" as const },
      { startDistance: 1.5, endDistance: 1.91, type: "downhill" as const },
    ];
    const t = terrainDistances(segments);
    expect(t.flat).toBeCloseTo(0.5);
    expect(t.uphill).toBeCloseTo(1);
    expect(t.downhill).toBeCloseTo(0.41);
    expect(t.uphill + t.flat + t.downhill).toBeCloseTo(1.91);
  });

  it("returns zeros for no segments", () => {
    expect(terrainDistances([])).toEqual({ uphill: 0, flat: 0, downhill: 0 });
  });
});

describe("one elevation gain for the whole page", () => {
  // 0 → 40 m climb in 1 m steps, ±1.5 m jitter on a flat, then down to 10 m.
  const climb = Array.from({ length: 41 }, (_, i) => i);
  const jitter = Array.from({ length: 40 }, (_, i) => 40 + (i % 2 ? 1.5 : -1.5));
  const descent = Array.from({ length: 31 }, (_, i) => 40 - i);
  const profile = [...climb, ...jitter, ...descent].map((elevation, i) => ({
    distanceKm: i * 0.1,
    elevation,
  }));

  it("the climbing chart ends at the same gain as the tile", () => {
    const curve = computeCumulativeGain(profile);
    const { gain } = profileGainLoss(profile);
    expect(curve[curve.length - 1].gain).toBe(gain);
  });

  it("ignores jitter but counts a climb made of small steps", () => {
    const { gain, loss } = profileGainLoss(profile);
    // Hysteresis drops a final partial step smaller than the 3 m threshold,
    // and the ±1.5 m jitter can shift the start of the descent by up to 1.5 m.
    expect(gain).toBeGreaterThan(40 - 3);
    expect(gain).toBeLessThanOrEqual(40);
    expect(loss).toBeGreaterThan(30 - 3 - 1.5);
    expect(loss).toBeLessThanOrEqual(31.5);
    // Summing every rise would count the jitter: ~40 + 20 × 3 m.
    const naive = profile.reduce(
      (s, p, i) => (i ? s + Math.max(0, p.elevation - profile[i - 1].elevation) : 0),
      0
    );
    expect(naive).toBeGreaterThan(90);
  });

  it("never goes down", () => {
    const curve = computeCumulativeGain(profile);
    for (let i = 1; i < curve.length; i++) {
      expect(curve[i].gain).toBeGreaterThanOrEqual(curve[i - 1].gain);
    }
  });

  it("handles an empty profile", () => {
    expect(computeCumulativeGain([])).toEqual([]);
    expect(profileGainLoss([])).toEqual({ gain: 0, loss: 0 });
  });
});
