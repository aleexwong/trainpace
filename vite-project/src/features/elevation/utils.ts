/**
 * Elevation feature utilities
 */

import {
  ELEVATION_NOISE_THRESHOLD_M,
  elevationGainWithThreshold,
} from "@/lib/elevationGain";

type ProfileLike = { distanceKm: number; elevation: number };

/**
 * Downsample an elevation profile to at most `maxPoints` using the
 * Largest-Triangle-Three-Buckets (LTTB) algorithm. LTTB preserves the visual
 * shape — peaks and valleys (steep climbs/descents) are kept rather than
 * averaged away — which keeps the rendered profile faithful while drastically
 * cutting the point count Chart.js must hit-test and redraw on hover.
 *
 * Returns the input unchanged when it already fits under the cap, so normal
 * routes are a cheap no-op. First and last points are always retained.
 */
export function downsampleProfile<T extends ProfileLike>(
  data: T[],
  maxPoints: number
): T[] {
  const n = data.length;
  if (maxPoints >= n || maxPoints <= 2) return data;

  const sampled: T[] = [];
  const bucketSize = (n - 2) / (maxPoints - 2);

  let a = 0; // index of the previously selected point
  sampled.push(data[a]); // always keep the first point

  for (let i = 0; i < maxPoints - 2; i++) {
    // Average point of the *next* bucket (used as the triangle's far vertex)
    let avgX = 0;
    let avgY = 0;
    const avgStart = Math.floor((i + 1) * bucketSize) + 1;
    let avgEnd = Math.floor((i + 2) * bucketSize) + 1;
    avgEnd = avgEnd < n ? avgEnd : n;
    const avgLength = avgEnd - avgStart || 1;
    for (let j = avgStart; j < avgEnd; j++) {
      avgX += data[j].distanceKm;
      avgY += data[j].elevation;
    }
    avgX /= avgLength;
    avgY /= avgLength;

    // Pick the point in the current bucket that forms the largest triangle
    // with point `a` and the next bucket's average.
    const rangeStart = Math.floor(i * bucketSize) + 1;
    const rangeEnd = Math.floor((i + 1) * bucketSize) + 1;
    const pointAX = data[a].distanceKm;
    const pointAY = data[a].elevation;

    let maxArea = -1;
    let maxAreaIndex = rangeStart;
    for (let j = rangeStart; j < rangeEnd; j++) {
      const area =
        Math.abs(
          (pointAX - avgX) * (data[j].elevation - pointAY) -
            (pointAX - data[j].distanceKm) * (avgY - pointAY)
        ) * 0.5;
      if (area > maxArea) {
        maxArea = area;
        maxAreaIndex = j;
      }
    }

    sampled.push(data[maxAreaIndex]);
    a = maxAreaIndex;
  }

  sampled.push(data[n - 1]); // always keep the last point
  return sampled;
}
/**
 * Build a cumulative elevation-*gain* profile from an elevation profile: the
 * "how much have I climbed by km X" curve.
 *
 * Uses the same noise filter as the route's total gain
 * (`elevationGainWithThreshold`, 3 m hysteresis), so the curve ends exactly at
 * the gain shown in the Elevation Gain tile. Summing every tiny rise instead
 * counted GPS jitter: Boston read ~280 m on this chart beside a smaller tile.
 */
export function computeCumulativeGain<T extends ProfileLike>(
  data: T[],
  threshold: number = ELEVATION_NOISE_THRESHOLD_M
): { distanceKm: number; gain: number }[] {
  let running = 0;
  let reference = data[0]?.elevation ?? 0;
  return data.map((p) => {
    if (p.elevation - reference >= threshold) {
      running += p.elevation - reference;
      reference = p.elevation;
    } else if (reference - p.elevation >= threshold) {
      reference = p.elevation;
    }
    return { distanceKm: p.distanceKm, gain: running };
  });
}

/**
 * Total gain and loss of a profile, with the same 3 m noise filter as
 * `computeCumulativeGain`. Every gain/loss number on the dashboard (tiles,
 * chart, race comparison) comes from here, so they cannot disagree.
 */
export function profileGainLoss<T extends ProfileLike>(
  data: T[],
  threshold: number = ELEVATION_NOISE_THRESHOLD_M
): { gain: number; loss: number } {
  const ele = data.map((p) => p.elevation).filter(Number.isFinite);
  return {
    gain: elevationGainWithThreshold(ele, threshold),
    loss: elevationGainWithThreshold(ele.map((e) => -e), threshold),
  };
}

/**
 * Format a split boundary in km without collapsing half-km splits:
 * 0.5 → "0.5", 1 → "1", 3.41 → "3.41". `toFixed(0)` turned 0–0.5 and
 * 0.5–1.0 into "0–1" and "1–1", so labels repeated.
 */
export function formatSplitKm(km: number): string {
  return String(Math.round(km * 100) / 100);
}

type TerrainSegment = {
  startDistance: number;
  endDistance: number;
  type: "uphill" | "downhill" | "flat";
};

/**
 * Uphill / flat / downhill distance summed from each segment's real length,
 * so the three always add up to the route distance (a short final split
 * counts as its actual length, not a full segment).
 */
export function terrainDistances(segments: TerrainSegment[]) {
  const totals = { uphill: 0, flat: 0, downhill: 0 };
  for (const s of segments) {
    totals[s.type] += Math.max(0, s.endDistance - s.startDistance);
  }
  return totals;
}

/**
 * Minetti et al. (2002) energy cost of running at a grade, relative to flat.
 * Same curve the analysis API uses for GAP (its `useMinettiCost` default),
 * so 0% is exactly 1.0.
 */
export function minettiCostMultiplier(gradePct: number): number {
  const g = Math.max(-0.45, Math.min(0.45, gradePct / 100));
  const cost =
    155.4 * g ** 5 - 30.4 * g ** 4 - 43.3 * g ** 3 + 46.3 * g ** 2 + 19.5 * g + 3.6;
  return cost / 3.6;
}

type PacedSegment = {
  type: "uphill" | "downhill" | "flat";
  grade: number;
  estimatedTimeMultiplier: number;
  energyRating: "low" | "medium" | "high";
  challengeRating: "easy" | "moderate" | "hard" | "brutal";
};

/**
 * The API's `estimatedTimeMultiplier` folds in a race-position fatigue curve
 * (×1.36 on the last flat 240 m of a 1.24 km route), and it rates late flat
 * splits "high" energy and "moderate" difficulty from position alone. Cached
 * analyses keep that shape, so normalise here: every split's pace becomes
 * terrain-only (grade cost, 1.0 on flat), and the API's phase-adjusted
 * multiplier is kept as `phaseAdjustedMultiplier` for a separately labelled
 * figure.
 */
export function toTerrainSegments<T extends PacedSegment>(
  segments: T[]
): Array<T & { phaseAdjustedMultiplier: number }> {
  return segments.map((seg) => ({
    ...seg,
    phaseAdjustedMultiplier: seg.estimatedTimeMultiplier,
    estimatedTimeMultiplier: minettiCostMultiplier(seg.grade),
    ...(seg.type === "flat"
      ? { energyRating: "low" as const, challengeRating: "easy" as const }
      : {}),
  }));
}
