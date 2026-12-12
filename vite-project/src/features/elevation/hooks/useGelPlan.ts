/**
 * Gel Plan Hook
 * Holds the runner's gel settings and works out the list of gel stops for the
 * route: every N minutes (at their pace) or N km, plus one before each big
 * climb. The runner can remove any stop and add their own.
 */

import { useCallback, useMemo, useState } from "react";
import { parseGpxTrackPoints } from "@/lib/gpxMetaData";
import {
  MAX_GEL_STOPS,
  buildCourse,
  findClimbs,
  formatPace,
  parsePace,
  planGelStops,
  sortStops,
  type Course,
  type CoursePoint,
  type GelStop,
} from "../gelPlan";
import { isUsableGpx } from "../gpxExport";

export type GelIntervalUnit = "min" | "km";

interface UseGelPlanParams {
  gpxText?: string | null;
  content?: string | null;
  displayPoints?: CoursePoint[] | null;
  /** The pace from the analysis settings, in minutes per km. */
  basePaceMinPerKm?: number | null;
  /** Only read the route while the dialog is open: big files take a moment to parse. */
  active?: boolean;
}

const EMPTY_COURSE: Course = { points: [], cumKm: [], totalKm: 0 };

const stopKey = (s: GelStop) => `${s.reason}:${s.km.toFixed(2)}`;

/** Full-detail course when the GPX text is in memory, else the display points. */
function planningCourse(
  gpxText?: string | null,
  content?: string | null,
  displayPoints?: CoursePoint[] | null
): Course {
  for (const text of [gpxText, content]) {
    if (!isUsableGpx(text)) continue;
    try {
      const course = buildCourse(parseGpxTrackPoints(text));
      if (course.points.length >= 2) return course;
    } catch {
      // Fall through to the next source.
    }
  }
  return buildCourse(displayPoints ?? []);
}

export function useGelPlan({
  gpxText,
  content,
  displayPoints,
  basePaceMinPerKm,
  active = true,
}: UseGelPlanParams) {
  const course = useMemo(
    () => (active ? planningCourse(gpxText, content, displayPoints) : EMPTY_COURSE),
    [active, gpxText, content, displayPoints]
  );

  const [enabled, setEnabled] = useState(false);
  const [unit, setUnit] = useState<GelIntervalUnit>("min");
  const [every, setEvery] = useState("40");
  // null until the runner types a pace, so a pace that loads later is used.
  const [typedPace, setPaceText] = useState<string | null>(null);
  const paceText =
    typedPace ??
    formatPace(basePaceMinPerKm && basePaceMinPerKm > 0 ? basePaceMinPerKm : 6);
  const [beforeClimbs, setBeforeClimbs] = useState(true);
  const [minClimbGainM, setMinClimbGainM] = useState(30);
  const [removed, setRemoved] = useState<Set<string>>(() => new Set());
  const [custom, setCustom] = useState<number[]>([]);

  const pace = parsePace(paceText);
  const everyNum = Number(every);
  const everyKm =
    Number.isFinite(everyNum) && everyNum > 0
      ? unit === "km"
        ? everyNum
        : pace
          ? everyNum / pace
          : null
      : null;

  const climbs = useMemo(
    () => findClimbs(course, minClimbGainM),
    [course, minClimbGainM]
  );

  const autoStops = useMemo(
    () => planGelStops(course, { everyKm, beforeClimbs, minClimbGainM }),
    [course, everyKm, beforeClimbs, minClimbGainM]
  );

  const stops: GelStop[] = useMemo(() => {
    if (!enabled) return [];
    const kept = autoStops.filter((s) => !removed.has(stopKey(s)));
    const extra = custom.map((km) => ({ km, reason: "custom" as const }));
    return sortStops([...kept, ...extra]).slice(0, MAX_GEL_STOPS);
  }, [enabled, autoStops, removed, custom]);

  const removeStop = useCallback((stop: GelStop) => {
    if (stop.reason === "custom") {
      setCustom((c) => c.filter((km) => km !== stop.km));
    } else {
      setRemoved((r) => new Set(r).add(stopKey(stop)));
    }
  }, []);

  /** Returns an error message, or null when the stop was added. */
  const addStop = useCallback(
    (km: number): string | null => {
      if (!Number.isFinite(km) || km <= 0 || km >= course.totalKm) {
        return `Choose a distance between 0 and ${course.totalKm.toFixed(1)} km.`;
      }
      if (stops.length >= MAX_GEL_STOPS) {
        return `You can have up to ${MAX_GEL_STOPS} gel stops.`;
      }
      setCustom((c) => [...c, Math.round(km * 100) / 100]);
      return null;
    },
    [course.totalKm, stops.length]
  );

  const resetEdits = useCallback(() => {
    setRemoved(new Set());
    setCustom([]);
  }, []);

  return {
    course,
    climbs,
    enabled,
    setEnabled,
    unit,
    setUnit,
    every,
    setEvery,
    paceText,
    setPaceText,
    pace,
    beforeClimbs,
    setBeforeClimbs,
    minClimbGainM,
    setMinClimbGainM,
    stops,
    hasEdits: removed.size > 0 || custom.length > 0,
    removeStop,
    addStop,
    resetEdits,
  };
}

export type GelPlanState = ReturnType<typeof useGelPlan>;
