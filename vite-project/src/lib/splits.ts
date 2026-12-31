import type { DistanceUnitPreference } from "@/lib/distanceUnit";
import { KM_PER_MILE } from "@/lib/units";

export interface Split {
  /** "1", "2", … or "Finish" for the last row. */
  label: string;
  /** Race time when the runner reaches this split. */
  elapsedSeconds: number;
  /** Average pace since the split before, in seconds per km or mile. */
  paceSeconds: number;
}

/** A leftover shorter than this (in km or miles) joins the split before it. */
const MIN_LEFTOVER = 0.01;

/** One split per km or mile, ending on the finish line. */
export function buildSplits(
  distanceKm: number,
  unit: DistanceUnitPreference,
  secondsAtKm: (km: number) => number
): Split[] {
  const kmPerUnit = unit === "mi" ? KM_PER_MILE : 1;
  const total = distanceKm / kmPerUnit;
  const marks: number[] = [];
  for (let mark = 1; mark < total - MIN_LEFTOVER; mark++) marks.push(mark);
  marks.push(total);

  let previousMark = 0;
  let previousSeconds = 0;
  return marks.map((mark, i) => {
    const elapsedSeconds = secondsAtKm(mark * kmPerUnit);
    const paceSeconds = (elapsedSeconds - previousSeconds) / (mark - previousMark);
    previousMark = mark;
    previousSeconds = elapsedSeconds;
    return {
      label: i === marks.length - 1 ? "Finish" : String(mark),
      elapsedSeconds,
      paceSeconds,
    };
  });
}

/**
 * Race time at each distance when the second half is run `percent` faster than
 * the first. 0 is an even pace. Always finishes in exactly `totalSeconds`.
 */
export function fasterSecondHalf(distanceKm: number, totalSeconds: number, percent: number) {
  const averagePace = totalSeconds / distanceKm;
  const change = percent / 200;
  const halfKm = distanceKm / 2;
  return (km: number) =>
    averagePace * (km + change * (km <= halfKm ? km : distanceKm - km));
}
