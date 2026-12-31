/**
 * One elevation gain/loss per built-in course (see
 * scripts/buildCourseElevation.ts). Race prep, route preview, the
 * simulator and the Elevation Finder sample all measure the same profile
 * the same way, so they can't disagree.
 */
import manifest from "@/data/course-elevation.json";
import { profileGainLoss } from "./utils";

type Entry = { docId: string; profileVersion: string; gainM: number; lossM: number };
const COURSES: Record<string, Entry | undefined> = manifest.courses;

/** Plain-language method, shown next to every measured figure. */
export const COURSE_ELEVATION_NOTE =
  "Elevation is measured from the course's GPX track. Rises and drops under 3 m are ignored.";

/** True when this course's gain/loss comes from the measured manifest. */
export function isMeasuredCourse(raceKey: string): boolean {
  return !!COURSES[raceKey];
}

/**
 * Gain/loss for a measured course. When the race page resolves to a
 * different route doc than the manifest's (a new edition swapped in via
 * `race_routes`), the same method runs on that doc's profile instead.
 * Returns null for courses not yet measured: callers keep their old source.
 */
export function courseGainLoss(
  raceKey: string,
  docId?: string,
  profile?: Array<{ distanceKm: number; elevation: number }>
): { gain: number; loss: number } | null {
  const entry = COURSES[raceKey];
  if (!entry) return null;
  if (!docId || docId === entry.docId) return { gain: entry.gainM, loss: entry.lossM };
  if (!profile || profile.length < 2) return null;
  const { gain, loss } = profileGainLoss(profile);
  return { gain: Math.round(gain), loss: Math.round(loss) };
}
