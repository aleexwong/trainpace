import { describe, expect, it } from "vitest";
import { calculateFuelPlan, formatFuelTime } from "./fuel-math";

describe("fuel timeline", () => {
  it.each([150, 180, 240, 300])("sums to the headline total for a %i min marathon", (finishTimeMin) => {
    const plan = calculateFuelPlan({ raceType: "Full", finishTimeMin, customCarbsPerHour: 75 });
    const sum = plan.fuelStops.reduce((a, s) => a + s.carbsNeeded, 0);
    expect(sum).toBe(plan.totalCarbs);
  });
});

describe("formatFuelTime", () => {
  it("carries a rounded 60 minutes into the hour", () => {
    expect(formatFuelTime(59.6)).toBe("1:00");
    expect(formatFuelTime(119.5)).toBe("2:00");
    expect(formatFuelTime(65.4)).toBe("1:05");
  });
});
