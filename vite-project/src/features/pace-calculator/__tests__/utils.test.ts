import { describe, expect, it } from "vitest";
import { buildTrainingZones } from "@/features/vdot-calculator/hooks/useVdotCalculator";
import { calculateVdot } from "@/features/vdot-calculator/vdot-math";
import { calculateTrainingPaces } from "../utils";

describe("tempo pace", () => {
  it.each([
    ["5K", 5, 1500],
    ["10K", 10, 3000],
    ["marathon", 42.195, 14400],
  ])("matches the VDOT threshold zone for a %s", (_name, km, seconds) => {
    const zone = buildTrainingZones(calculateVdot(km * 1000, seconds))[2];
    const perKm = calculateTrainingPaces(seconds, km, "km", "km").tempo;
    const perMile = calculateTrainingPaces(seconds, km / 1.60934, "miles", "Miles").tempo;
    expect(perKm).toBe(`${zone.pacePerKm.replace(" – ", "-")} min/km`);
    expect(perMile).toBe(`${zone.pacePerMile.replace(" – ", "-")} min/miles`);
  });

  it("is slower than race pace for a 5K", () => {
    expect(calculateTrainingPaces(1500, 5, "km", "km").tempo).toBe("5:16-5:31 min/km");
  });
});

describe("Yasso 800 pace", () => {
  it("is the same for a race entered in km or miles", () => {
    const fromKm = calculateTrainingPaces(3000, 10, "km", "km").yasso;
    const fromMiles = calculateTrainingPaces(3000, 10 / 1.60934, "miles", "Miles").yasso;
    expect(fromKm).toBe("3:30-4:00 min/800m");
    expect(fromMiles).toBe(fromKm);
  });
});
