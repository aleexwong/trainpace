import { describe, expect, it } from "vitest";
import { calculateFuelPlan } from "./fuel-math";

describe("fuel timeline", () => {
  it.each([150, 180, 240, 300])("sums to the headline total for a %i min marathon", (finishTimeMin) => {
    const plan = calculateFuelPlan({ raceType: "Full", finishTimeMin, customCarbsPerHour: 75 });
    const sum = plan.fuelStops.reduce((a, s) => a + s.carbsNeeded, 0);
    expect(sum).toBe(plan.totalCarbs);
  });
});
