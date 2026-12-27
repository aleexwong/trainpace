import { describe, expect, it } from "vitest";
import { generateTrainingPlan, importedPaceToKm } from "../plan-math";
import { displayPlanPaces, formatPlanDistance, formatPlanPace, planDistance, planWeekDistance } from "../utils/planUnits";

describe("plan units", () => {
  it("shows distances in the runner's unit", () => {
    expect(formatPlanDistance(16.1, "mi")).toBe("10 mi");
    expect(formatPlanDistance(5, "mi")).toBe("3.1 mi");
    expect(formatPlanDistance(16.1, "km")).toBe("16.1 km");
  });

  it("shows paces and ranges in the runner's unit", () => {
    expect(formatPlanPace("5:00", "mi")).toBe("8:03");
    expect(formatPlanPace("5:00–6:00", "mi")).toBe("8:03–9:39");
    expect(formatPlanPace("5:00", "km")).toBe("5:00");
  });

  it("totals each week from the runs shown", () => {
    const plan = generateTrainingPlan(
      { goalRace: "Marathon", raceDate: "2027-06-06", currentFitness: "intermediate", availableDays: ["Tue", "Thu", "Sat", "Sun"] },
      new Date("2027-01-10T12:00:00"),
    );
    for (const week of plan.weeks) {
      const shown = week.days.reduce((sum, d) => sum + planDistance(d.workout.distanceKm ?? 0, "mi"), 0);
      expect(planWeekDistance(week, "mi")).toBeCloseTo(shown, 5);
      expect(planWeekDistance(week, "km")).toBe(week.totalKm);
    }
  });

  it("does not convert older plans saved in miles twice", () => {
    const old = {
      easy: "8:03-9:39 min/miles", long: "8:03-9:39 min/miles", tempo: "8:03-8:03 min/miles",
      interval: "8:03-8:03 min/miles", recovery: "8:33",
    };
    expect(displayPlanPaces(old, "mi")).toMatchObject({ easy: "8:03–9:39", tempo: "8:03", recovery: "8:33" });
    expect(displayPlanPaces(old, "km")).toMatchObject({ easy: "5:00–6:00", tempo: "5:00", recovery: "5:19" });
  });

  it("returns a pace imported in miles to within a second", () => {
    for (let sec = 240; sec <= 900; sec++) {
      const pace = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
      const [m, s] = formatPlanPace(importedPaceToKm(`${pace} min/mi`)!, "mi").split(":").map(Number);
      expect(Math.abs(m * 60 + s - sec)).toBeLessThanOrEqual(1);
    }
  });
});
