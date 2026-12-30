import { Segment } from "@/types/elevation";

/**
 * Computes the total time for an array of segments
 * @param segments - Array of segments
 * @param basePaceMinPerKm - Base pace in min/km
 * @returns Total time in minutes
 */
export function computeTotalTime(
  segments: Segment[],
  basePaceMinPerKm: number
): number {
  return segments.reduce(
    (sum, seg) =>
      sum + seg.length * basePaceMinPerKm * seg.estimatedTimeMultiplier,
    0
  );
}

/**
 * Computes difficulty weight as positive overhead beyond base pace
 * Used for computing % of total difficulty
 * @param segments - Array of segments
 * @param basePaceMinPerKm - Base pace in min/km
 * @returns Total difficulty weight
 */
export function computeDifficultyWeight(
  segments: Segment[],
  basePaceMinPerKm: number
): number {
  return segments.reduce((sum, seg) => {
    const overhead = Math.max(0, seg.estimatedTimeMultiplier - 1);
    return sum + seg.length * basePaceMinPerKm * overhead;
  }, 0);
}
