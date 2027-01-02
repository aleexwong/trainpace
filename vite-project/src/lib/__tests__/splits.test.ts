import { describe, expect, it } from "vitest";
import { buildSplits, fasterSecondHalf } from "../splits";
import { MARATHON_KM } from "../units";

const FOUR_HOURS = 14_400;

describe("buildSplits", () => {
  it("gives the usual mile splits for a 4:00:00 marathon", () => {
    const splits = buildSplits(MARATHON_KM, "mi", fasterSecondHalf(MARATHON_KM, FOUR_HOURS, 0));
    expect(splits).toHaveLength(27);
    expect(Math.round(splits[0].paceSeconds)).toBe(9 * 60 + 9);
    expect(Math.round(splits[19].elapsedSeconds)).toBe(3 * 3600 + 3 * 60 + 5);
    // The last 0.2 mile is a pace too, not the seconds it took.
    expect(Math.round(splits[26].paceSeconds)).toBe(9 * 60 + 9);
    expect(splits[26].label).toBe("Finish");
  });

  it("ends a whole distance on the finish, with no extra row", () => {
    const splits = buildSplits(5, "km", fasterSecondHalf(5, 1500, 0));
    expect(splits.map((s) => s.label)).toEqual(["1", "2", "3", "4", "Finish"]);
  });

  it("runs the second half 2% faster and still hits the goal time", () => {
    const at = fasterSecondHalf(MARATHON_KM, FOUR_HOURS, 2);
    expect(at(MARATHON_KM / 2)).toBeCloseTo(7272);
    expect(at(MARATHON_KM)).toBeCloseTo(FOUR_HOURS);
  });
});
