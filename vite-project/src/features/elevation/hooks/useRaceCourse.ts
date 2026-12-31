/**
 * A built-in race course (a key of marathon-data.json) with its live route
 * data. Race prep and route preview both use this, so they can't disagree.
 */
import { useEffect, useMemo, useState } from "react";
import { doc, getDoc } from "firebase/firestore";

import marathonData from "@/data/marathon-data.json";
import { db } from "@/lib/firebase";
import { resolveRaceOverride } from "@/config/routes";
import { courseGainLoss } from "../courseElevation";

export type CoursePoint = { lat: number; lng: number; ele?: number; dist?: number };

export interface RaceCourse {
  name: string;
  city: string;
  country: string;
  /** Official race distance in km. A GPX track usually measures long, so never use its length. */
  distance: number;
  elevationGain: number;
  elevationLoss: number;
  startElevation: number;
  endElevation: number;
  description: string;
  raceDate: string;
  website: string;
  /** gpx_uploads doc id of the bundled course route. */
  slug: string;
  tips: string[];
  paceStrategy?: {
    type: string;
    summary: string;
    segments: Array<{ miles: string; terrain: string; advice: string }>;
  };
  fuelingNotes?: string;
  faq?: Array<{ question: string; answer: string }>;
  thumbnailPoints: CoursePoint[];
}

const COURSES: Record<string, RaceCourse | undefined> = marathonData;

type RouteDoc = {
  staticRouteData?: {
    totalElevationGain?: number;
    totalElevationLoss?: number;
    elevationProfile?: Array<{ distanceKm: number; elevation: number }>;
  };
  metadata?: {
    elevationGain?: number;
    elevationLoss?: number;
    startElevation?: number;
    endElevation?: number;
  };
  thumbnailPoints?: CoursePoint[];
  displayPoints?: CoursePoint[];
};

const firstFinite = (...values: unknown[]) =>
  values.find((v): v is number => Number.isFinite(v));

function mergeRouteDoc(
  raceKey: string,
  course: RaceCourse,
  docId: string,
  data: RouteDoc
): RaceCourse {
  const stats = data.staticRouteData;
  const meta = data.metadata;
  const profile = stats?.elevationProfile;
  const points = data.thumbnailPoints?.length
    ? data.thumbnailPoints
    : data.displayPoints ?? [];
  // Measured courses use the shared figure (see courseElevation.ts).
  const measured = courseGainLoss(raceKey, docId, profile);

  return {
    ...course,
    elevationGain:
      firstFinite(measured?.gain, stats?.totalElevationGain, meta?.elevationGain) ??
      course.elevationGain,
    elevationLoss:
      firstFinite(measured?.loss, stats?.totalElevationLoss, meta?.elevationLoss) ??
      course.elevationLoss,
    startElevation: Math.round(
      firstFinite(profile?.[0]?.elevation, meta?.startElevation, points[0]?.ele) ??
        course.startElevation
    ),
    endElevation: Math.round(
      firstFinite(
        profile?.[profile.length - 1]?.elevation,
        meta?.endElevation,
        points[points.length - 1]?.ele
      ) ?? course.endElevation
    ),
    thumbnailPoints: points.length ? points : course.thumbnailPoints,
  };
}

type Load = {
  key: string;
  settled: boolean;
  docId?: string;
  raceDate?: string;
  live?: RaceCourse;
  elevationFromGpx?: boolean;
  error?: string;
};

export function useRaceCourse(raceKey: string | undefined) {
  // hasOwn: a slug like "constructor" must not find Object.prototype.
  const bundled =
    raceKey && Object.prototype.hasOwnProperty.call(COURSES, raceKey)
      ? COURSES[raceKey]
      : undefined;
  const [state, setState] = useState<Load | null>(null);

  useEffect(() => {
    if (!raceKey || !bundled) {
      setState(null);
      return;
    }
    let cancelled = false;
    const update = (patch: Partial<Load>) => {
      if (!cancelled) setState((prev) => ({ ...(prev as Load), ...patch }));
    };
    setState({ key: raceKey, settled: false });

    const load = async () => {
      try {
        const { docId, raceDate } = await resolveRaceOverride(raceKey, bundled.slug);
        update({ docId, raceDate });
        const snap = await getDoc(doc(db, "gpx_uploads", docId));
        if (snap.exists()) {
          const data = snap.data() as RouteDoc;
          update({
            live: mergeRouteDoc(raceKey, bundled, docId, data),
            elevationFromGpx:
              firstFinite(
                data.staticRouteData?.totalElevationGain,
                data.metadata?.elevationGain
              ) !== undefined,
          });
        }
      } catch (err) {
        console.error("Failed to load race course:", err);
        update({ error: (err as Error)?.message ?? "Failed to load route points" });
      } finally {
        update({ settled: true });
      }
    };
    load();

    return () => {
      cancelled = true;
    };
  }, [raceKey, bundled]);

  // State from a previous key is never shown for the current one.
  const current = state && state.key === raceKey ? state : undefined;
  const raceDate = current?.raceDate ?? bundled?.raceDate;
  const live = current?.live;
  const course = useMemo(() => {
    const base = live ?? bundled;
    return base && raceDate ? { ...base, raceDate } : base;
  }, [live, bundled, raceDate]);

  return {
    course,
    resolvedDocId: current?.docId,
    raceDate,
    /** True when the shown gain comes from the route's GPX track, not the bundled data. */
    elevationFromGpx: Boolean(current?.elevationFromGpx),
    /** True until the live points have arrived or are known not to exist. */
    pointsPending: Boolean(bundled) && !current?.settled,
    error: current?.error,
  };
}
