/**
 * Plans are generated and stored in km. These convert for display only, so a
 * saved plan never changes when the runner switches units.
 */
import type { DistanceUnitPreference } from "@/lib/distanceUnit";
import { importedPaceToKm } from "../plan-math";
import type { PlanPaces, TrainingWeek } from "../types";
import { KM_PER_MILE } from "@/lib/units";

/** A plan distance in the runner's unit, without the unit name. */
export function planDistance(km: number, unit: DistanceUnitPreference): number {
  return unit === "mi" ? +(km / KM_PER_MILE).toFixed(1) : km;
}

export function formatPlanDistance(km: number, unit: DistanceUnitPreference): string {
  return `${planDistance(km, unit)} ${unit}`;
}

/** Adds up the rounded runs, so the week's total matches the runs shown in it. */
export function planWeekDistance(week: TrainingWeek, unit: DistanceUnitPreference): number {
  const sum = week.days.reduce((total, d) => total + planDistance(d.workout.distanceKm ?? 0, unit), 0);
  return +sum.toFixed(1);
}

/** A stored per-km pace or range ("6:49–7:23") in the runner's unit. */
export function formatPlanPace(perKm: string, unit: DistanceUnitPreference): string {
  if (unit === "km") return perKm;
  return perKm.replace(/(\d+):(\d{2})/g, (_match, min, sec) => {
    const total = Math.round((Number(min) * 60 + Number(sec)) * KM_PER_MILE);
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
  });
}

/**
 * A plan's paces in the runner's unit. Plans saved before 2026-12-20 can hold
 * the pace calculator's own text ("10:58-11:53 min/miles"). Their recovery pace
 * was derived from the easy pace and lost its unit, so it follows the easy pace.
 */
export function displayPlanPaces(paces: PlanPaces, unit: DistanceUnitPreference): PlanPaces {
  const savedPerMile = /\/\s*mi/i.test(paces.easy);
  const entries = Object.entries(paces).map(([zone, pace]) => {
    const labelled = savedPerMile && !pace.includes("/") ? `${pace} min/mi` : pace;
    const perKm = importedPaceToKm(labelled);
    return [zone, perKm ? formatPlanPace(perKm, unit) : pace];
  });
  return Object.fromEntries(entries) as PlanPaces;
}
