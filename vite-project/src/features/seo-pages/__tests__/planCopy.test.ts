import { describe, expect, it } from "vitest";
import { generateTrainingPlan } from "@/features/plan/plan-math";
import type { FitnessLevel, GoalRace } from "@/features/plan/types";
import { calculateTrainingPaces } from "@/features/pace-calculator/utils";
import { calculatorSeoPages, planSeoPages } from "../seoPages";

// The SEO copy quotes numbers from the plan builder and pace calculator. These
// fail when either changes, so the pages can't silently disagree with the tool.
const copy = (slug: string) => {
  const page = [...planSeoPages, ...calculatorSeoPages].find((p) => p.slug === slug);
  if (!page) throw new Error(`No SEO page: ${slug}`);
  return JSON.stringify(page);
};

const NOW = new Date(2026, 11, 28, 12); // a Monday, so N weeks fit exactly
const raceIn = (weeks: number) => new Date(Date.UTC(2026, 11, 28 + weeks * 7 - 1)).toISOString().slice(0, 10);

describe("plan page volumes match the generator (default 4 days)", () => {
  it.each<[string, GoalRace, FitnessLevel, number]>([
    ["marathon-training-plan-beginners", "Marathon", "beginner", 16],
    ["16-week-marathon-training-plan", "Marathon", "beginner", 16],
    ["16-week-marathon-training-plan", "Marathon", "intermediate", 16],
    ["20-week-marathon-training-plan", "Marathon", "advanced", 20],
    ["12-week-marathon-training-plan", "Marathon", "intermediate", 12],
    ["sub-4-marathon-training-plan", "Marathon", "intermediate", 18],
    ["half-marathon-training-plan-beginners", "Half Marathon", "beginner", 12],
    ["12-week-half-marathon-training-plan", "Half Marathon", "beginner", 12],
    ["12-week-half-marathon-training-plan", "Half Marathon", "intermediate", 12],
    ["sub-2-hour-half-marathon-training-plan", "Half Marathon", "beginner", 12],
    ["10-week-10k-training-plan", "10K", "beginner", 10],
    ["10-week-10k-training-plan", "10K", "intermediate", 10],
    ["10k-training-plan-beginners", "10K", "beginner", 10],
    ["8-week-5k-training-plan", "5K", "beginner", 8],
    ["8-week-5k-training-plan", "5K", "intermediate", 8],
    ["5k-training-plan-beginners", "5K", "beginner", 8],
  ])("%s: %s %s", (slug, goalRace, currentFitness, weeks) => {
    const plan = generateTrainingPlan(
      { goalRace, currentFitness, raceDate: raceIn(weeks), availableDays: ["Tue", "Thu", "Sat", "Sun"] },
      NOW
    );
    expect(plan.weeks).toHaveLength(weeks);
    const km = plan.weeks.map((w) => w.totalKm);
    expect(copy(slug)).toContain(
      `4 days a week: about ${Math.round(km[0])} rising to ${Math.round(Math.max(...km))} km/week`
    );
  });
});

describe("quoted tempo ranges match the calculator", () => {
  it.each<[string, number, number]>([
    ["sub-22-5k-pace", 5, 22 * 60],
    ["sub-35-10k-pace", 10, 35 * 60],
    ["sub-55-10k-pace", 10, 55 * 60],
    ["sub-1-40-half-marathon-pace", 21.1, 100 * 60],
    ["sub-4-marathon-training-plan", 42.2, 4 * 3600 - 1],
    ["sub-2-hour-half-marathon-training-plan", 21.1, 2 * 3600 - 1],
  ])("%s", (slug, km, seconds) => {
    const range = calculateTrainingPaces(seconds, km, "km", "km").tempo.replace(" min", "");
    expect(copy(slug)).toContain(range);
  });
});
