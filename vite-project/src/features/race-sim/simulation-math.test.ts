import { describe, expect, it } from "vitest";
import { courseDifficultyFactor, courseSecondsAtKm, realisticCourseTime, simulate, timeStringToSeconds } from "./simulation-math";
import type { CoursePoint } from "./types";

const distanceKm = 42.195;
const goalTime = 12_600;

function course(elevationChange: number): CoursePoint[] {
  return [
    { dist: 0, ele: 1500, lat: 0, lng: 0 },
    { dist: distanceKm, ele: 1500 + elevationChange, lat: 0, lng: 0 },
  ];
}

describe("race simulator course difficulty", () => {
  it.each([
    { elevationChange: 1500, expectedSign: 1 },
    { elevationChange: 0, expectedSign: 0 },
    { elevationChange: -1500, expectedSign: -1 },
  ])("agrees with the course ranking for $elevationChange m of climb", ({ elevationChange, expectedSign }) => {
    const points = course(elevationChange);
    const result = simulate(points, goalTime);
    const sameEffortTime = realisticCourseTime(goalTime, points, distanceKm);

    expect(Math.sign(result.courseDifficultyFactorPercent)).toBe(expectedSign);
    expect(result.courseDifficultyFactorPercent).toBe(courseDifficultyFactor(points));
    expect(result.courseDifficultyFactorPercent).toBeCloseTo(Math.round((sameEffortTime / goalTime - 1) * 100));
    expect(result.checkpoints.at(-1)?.cumulativeTimeSeconds).toBeCloseTo(goalTime);
  });
});

describe("checkpoint split pace", () => {
  it("is the average pace since the previous checkpoint", () => {
    const pts: CoursePoint[] = [
      { dist: 0, ele: 0, lat: 0, lng: 0 },
      { dist: 12, ele: 0, lat: 0, lng: 0 },
      { dist: 19, ele: 140, lat: 0, lng: 0 },
      { dist: 21.0975, ele: 0, lat: 0, lng: 0 },
    ];
    const { checkpoints } = simulate(pts, 7200, 21.0975);
    checkpoints.forEach((cp, i) => {
      const prev = checkpoints[i - 1];
      const expected =
        (cp.cumulativeTimeSeconds - (prev?.cumulativeTimeSeconds ?? 0)) /
        (cp.distKm - (prev?.distKm ?? 0));
      expect(cp.paceSecPerKm).toBeCloseTo(expected);
    });
  });
});

describe("timeStringToSeconds", () => {
  it.each(["1:99:99", "3:60:00", "banana", "tomorrow", "1:2:3:4", "", "0:00:00"])(
    "rejects %s",
    (v) => expect(timeStringToSeconds(v)).toBe(0)
  );
  it("parses valid times", () => {
    expect(timeStringToSeconds("3:59:59")).toBe(14399);
    expect(timeStringToSeconds("25:00")).toBe(1500);
  });
});

describe("courseSecondsAtKm", () => {
  it("agrees with the checkpoints on the page", () => {
    const points = [0, 10, 25, distanceKm].map((dist, i) => ({ dist, ele: [0, 200, 50, 90][i], lat: 0, lng: 0 }));
    const { segments, checkpoints } = simulate(points, goalTime);
    for (const cp of checkpoints) {
      expect(courseSecondsAtKm(segments, cp.distKm)).toBeCloseTo(cp.cumulativeTimeSeconds);
    }
  });
});
