import { MAX_CARBS_PER_HOUR, MIN_CARBS_PER_HOUR, RACE_SETTINGS, type RaceType } from "./types";

interface SharedFuelPlan {
  raceType: RaceType;
  finishTimeMin: number;
  carbsPerHour: number;
}

/**
 * Link that opens this plan. It carries the carbs per hour, never the weight
 * behind it: the plan is the same and the runner's weight stays private.
 */
export function buildFuelShareUrl({ raceType, finishTimeMin, carbsPerHour }: SharedFuelPlan): string {
  const total = Math.round(finishTimeMin);
  // The 10K form has a minutes field only.
  const hours = raceType === "10K" ? 0 : Math.floor(total / 60);
  const params = new URLSearchParams({
    raceType,
    hours: String(hours),
    minutes: String(total - hours * 60),
    carbs: String(carbsPerHour),
  });
  return `${window.location.origin}/fuel?${params}`;
}

/** Reads a share link, or a Race Simulator link (which has no carbs). */
export function parseFuelParams(params: URLSearchParams) {
  const raceType = params.get("raceType");
  const hours = params.get("hours") ?? "";
  const minutes = params.get("minutes") ?? "";
  if (!raceType || !Object.keys(RACE_SETTINGS).includes(raceType)) return undefined;
  if (!/^\d{1,2}$/.test(hours) || !/^\d{1,3}$/.test(minutes)) return undefined;

  const race = raceType as RaceType;
  const carbs = params.get("carbs") ?? "";
  const carbsPerHour = Number(carbs);
  const validCarbs =
    /^\d{2,3}$/.test(carbs) &&
    carbsPerHour >= MIN_CARBS_PER_HOUR &&
    carbsPerHour <= MAX_CARBS_PER_HOUR[race];

  return {
    raceType: race,
    timeHours: hours,
    timeMinutes: minutes,
    carbsPerHour: validCarbs ? carbsPerHour : undefined,
  };
}
