import { describe, it, expect } from "vitest";
import { validatePaceInputs } from "../utils";
import {
  calculateVdot,
  isPlausibleRaceResult,
  VDOT_MIN,
  VDOT_MAX,
} from "@/features/vdot-calculator/vdot-math";

describe("validatePaceInputs", () => {
  it("rejects a 2:00 5K", () => {
    const r = validatePaceInputs("5", "", "2", "0", "km");
    expect(r.isValid).toBe(false);
    expect(r.errors.time).toMatch(/VDOT 10–90/);
  });

  it("accepts a 25:00 5K and an 800 m in 1:55", () => {
    expect(validatePaceInputs("5", "", "25", "0", "km").isValid).toBe(true);
    expect(validatePaceInputs("0.8", "", "1", "55", "km").isValid).toBe(true);
  });

  it("normalises miles before checking (3.1 mi in 2:00 is the same typo)", () => {
    expect(validatePaceInputs("3.1", "", "2", "0", "miles").isValid).toBe(false);
    expect(validatePaceInputs("3.1", "", "25", "0", "miles").isValid).toBe(true);
  });

  it("rejects malformed, zero and non-finite input", () => {
    expect(validatePaceInputs("", "", "25", "0").errors.distance).toBeDefined();
    expect(validatePaceInputs("abc", "", "25", "0").errors.distance).toBeDefined();
    expect(validatePaceInputs("Infinity", "", "25", "0").errors.distance).toBeDefined();
    expect(validatePaceInputs("0", "", "25", "0").errors.distance).toBeDefined();
    expect(validatePaceInputs("5", "", "0", "0").errors.time).toBeDefined();
    expect(validatePaceInputs("5", "", "61", "0").errors.time).toBeDefined();
  });
});

describe("isPlausibleRaceResult", () => {
  // Solve for the 5K time that lands exactly on a VDOT, by bisection.
  const timeForVdot = (target: number) => {
    let lo = 60, hi = 36000;
    for (let i = 0; i < 100; i++) {
      const mid = (lo + hi) / 2;
      if (calculateVdot(5000, mid) > target) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  };

  it("is inclusive at both bounds", () => {
    const atMax = timeForVdot(VDOT_MAX);
    const atMin = timeForVdot(VDOT_MIN);
    expect(isPlausibleRaceResult(5000, atMax + 0.01)).toBe(true);
    expect(isPlausibleRaceResult(5000, atMax - 1)).toBe(false);
    expect(isPlausibleRaceResult(5000, atMin - 0.01)).toBe(true);
    expect(isPlausibleRaceResult(5000, atMin + 60)).toBe(false);
  });

  it("rejects zero, negative and NaN", () => {
    expect(isPlausibleRaceResult(0, 1500)).toBe(false);
    expect(isPlausibleRaceResult(5000, -1)).toBe(false);
    expect(isPlausibleRaceResult(NaN, 1500)).toBe(false);
  });
});
