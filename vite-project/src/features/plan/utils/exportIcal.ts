/**
 * Training Plan → iCalendar (.ics) export
 *
 * Generates a .ics file with one VEVENT per non-rest training day.
 * Each event lands on the correct calendar date based on the week's
 * position relative to race day and the day-of-week label.
 */

import dayjs, { type Dayjs } from "dayjs";
import utc from "dayjs/plugin/utc";
import type { DistanceUnitPreference } from "@/lib/distanceUnit";
import type { TrainingPlan, TrainingDay, TrainingWeek } from "../types";
import { formatPlanDistance } from "./planUnits";
import { DAY_OFFSET, mondayOffsetFromDayOfWeek } from "./planSchedule";

dayjs.extend(utc);

function formatIcalDate(date: Dayjs): string {
  return date.utc().format("YYYYMMDD[T]HHmmss[Z]");
}

function uid(planId: string, week: number, day: string): string {
  return `trainpace-${planId}-w${week}-${day}@trainpace.com`;
}

function escapeIcal(str: string): string {
  return str
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

/**
 * Compute the Monday of the week that contains `raceDate`, in UTC (so the
 * exported .ics timestamps don't drift with the exporting browser's
 * timezone). Week 1 starts (totalWeeks - 1) weeks before raceDate's week.
 * Reuses the shared Monday-offset formula from planSchedule.ts; only the
 * UTC vs. local date arithmetic differs from planSchedule's own
 * `weekStartMonday`.
 */
function getWeekStartMonday(raceDate: Dayjs, weekNumber: number, totalWeeks: number): Dayjs {
  const raceMonday = raceDate.add(mondayOffsetFromDayOfWeek(raceDate.day()), "day");
  // Weeks are numbered 1..totalWeeks. Race week = totalWeeks.
  return raceMonday.subtract((totalWeeks - weekNumber) * 7, "day");
}

function buildEvent(
  day: TrainingDay,
  weekMonday: Dayjs,
  week: TrainingWeek,
  planId: string,
  planName: string,
  unit: DistanceUnitPreference
): string {
  const offset = DAY_OFFSET[day.day] ?? 0;
  // Default workout time: 7:00 AM UTC (reasonable morning run time)
  const eventDate = weekMonday.add(offset, "day").hour(7).minute(0).second(0).millisecond(0);
  const endDate = eventDate.add(day.workout.durationMin || 60, "minute");

  const distPart = day.workout.distanceKm
    ? ` (${formatPlanDistance(day.workout.distanceKm, unit)})`
    : "";
  const summary = `${day.workout.label}${distPart} — ${week.phase}`;

  let description = day.workout.description;
  if (day.workout.paceZone) {
    description += `\\nPace: ${day.workout.paceZone}`;
  }
  description += `\\nWeek ${week.weekNumber} of ${planName}`;

  const now = dayjs();

  return [
    "BEGIN:VEVENT",
    `UID:${uid(planId, week.weekNumber, day.day)}`,
    `DTSTAMP:${formatIcalDate(now)}`,
    `DTSTART:${formatIcalDate(eventDate)}`,
    `DTEND:${formatIcalDate(endDate)}`,
    `SUMMARY:${escapeIcal(summary)}`,
    `DESCRIPTION:${escapeIcal(description)}`,
    `CATEGORIES:Training,Running,${escapeIcal(week.phase)}`,
    "STATUS:CONFIRMED",
    "TRANSP:OPAQUE",
    "END:VEVENT",
  ].join("\r\n");
}

export function exportPlanAsIcal(plan: TrainingPlan, unit: DistanceUnitPreference): void {
  const planId = plan.id ?? `plan-${Date.now()}`;
  const raceDate = dayjs.utc(`${plan.raceDate}T12:00:00Z`);

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TrainPace//Training Plan//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcal(plan.name)}`,
    "X-WR-TIMEZONE:UTC",
  ];

  for (const week of plan.weeks) {
    const weekMonday = getWeekStartMonday(raceDate, week.weekNumber, plan.totalWeeks);

    for (const day of week.days) {
      if (day.workout.type === "rest" || day.workout.type === "race") continue;
      lines.push(buildEvent(day, weekMonday, week, planId, plan.name, unit));
    }
  }

  // Add the race day as an all-day event
  const raceDateStr = raceDate.format("YYYYMMDD");
  const raceEndDateStr = raceDate.add(1, "day").format("YYYYMMDD");
  lines.push(
    "BEGIN:VEVENT",
    `UID:trainpace-${planId}-raceday@trainpace.com`,
    `DTSTAMP:${formatIcalDate(dayjs())}`,
    `DTSTART;VALUE=DATE:${raceDateStr}`,
    `DTEND;VALUE=DATE:${raceEndDateStr}`,
    `SUMMARY:🏁 ${escapeIcal(plan.goalRace)} — Race Day!`,
    `DESCRIPTION:${escapeIcal(`${plan.goalRace} race day. Trained with TrainPace. Good luck!`)}`,
    "CATEGORIES:Race,Running",
    "STATUS:CONFIRMED",
    "END:VEVENT"
  );

  lines.push("END:VCALENDAR");

  const icsContent = lines.join("\r\n");
  const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${plan.name.replace(/[^a-z0-9]/gi, "-").toLowerCase()}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}
