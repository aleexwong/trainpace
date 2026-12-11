/**
 * Gel stops — planning where on a course a runner should take a gel, and
 * turning those stops into points that sit exactly on the course line.
 *
 * A watch only treats a waypoint as a course point (and alerts the runner as
 * they get close) when the point is on, or very near, the course: Garmin
 * Connect's GPX import uses about 35 m. So every stop is placed by distance
 * along the course and then interpolated onto the line, never left floating.
 *
 * Pure functions only, so they run in unit tests without a browser.
 */

export type CoursePoint = { lat: number; lng: number; ele?: number };

export interface Course {
  points: CoursePoint[];
  /** Distance in km from the start to each point. Same length as `points`. */
  cumKm: number[];
  totalKm: number;
}

export interface Climb {
  startKm: number;
  endKm: number;
  gainM: number;
}

export type GelStopReason = "interval" | "climb" | "custom";

export interface GelStop {
  km: number;
  reason: GelStopReason;
  /** For a climb stop: the gain of the climb it prepares for (metres). */
  climbGainM?: number;
}

export interface GelPlanOptions {
  /** Take a gel every this many km. null or 0 turns interval stops off. */
  everyKm: number | null;
  /** Also add a stop shortly before each big climb. */
  beforeClimbs: boolean;
  /** A climb counts as "big" from this much gain (metres). */
  minClimbGainM?: number;
  /** How far before the foot of a climb the gel goes (km). */
  climbLeadKm?: number;
}

/** Placed gel stop, ready to write into a file. */
export interface PlacedGelStop extends CoursePoint {
  km: number;
  name: string;
  reason: GelStopReason;
}

/** Most Garmin watches hold about 50 course points, turns included. */
export const MAX_GEL_STOPS = 20;
/** No gel in the first stretch: runners are fuelled at the start. */
export const NO_GEL_BEFORE_KM = 2;
/** No gel at all in the last stretch: it will not kick in before the finish. */
export const NO_GEL_LAST_KM = 1;
/**
 * No timed gel in the last 5 km (less on short routes): a runner that close
 * to the finish does not need one. A climb gel or the runner's own can still go there.
 */
export function noTimedGelLastKm(totalKm: number): number {
  return Math.max(NO_GEL_LAST_KM, Math.min(5, totalKm / 4));
}

const toRad = (deg: number) => (deg * Math.PI) / 180;

export function haversineKm(a: CoursePoint, b: CoursePoint): number {
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function isValid(p: CoursePoint): boolean {
  return (
    Number.isFinite(p.lat) &&
    Number.isFinite(p.lng) &&
    Math.abs(p.lat) <= 90 &&
    Math.abs(p.lng) <= 180
  );
}

export function buildCourse(points: CoursePoint[]): Course {
  const pts = points.filter(isValid);
  const cumKm: number[] = [];
  let total = 0;
  pts.forEach((p, i) => {
    if (i > 0) total += haversineKm(pts[i - 1], p);
    cumKm.push(total);
  });
  return { points: pts, cumKm, totalKm: total };
}

/** The point on the course line at `km` from the start (linear interpolation). */
export function pointAtKm(course: Course, km: number): CoursePoint {
  const { points, cumKm } = course;
  if (points.length === 0) throw new Error("Empty course");
  if (km <= 0) return points[0];
  if (km >= course.totalKm) return points[points.length - 1];

  // Binary search for the first point at or past `km`.
  let lo = 0;
  let hi = cumKm.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cumKm[mid] < km) lo = mid + 1;
    else hi = mid;
  }
  const b = points[lo];
  const a = points[lo - 1] ?? b;
  const span = cumKm[lo] - (cumKm[lo - 1] ?? 0);
  const t = span > 0 ? (km - cumKm[lo - 1]) / span : 0;
  const ele =
    Number.isFinite(a.ele) && Number.isFinite(b.ele)
      ? (a.ele as number) + ((b.ele as number) - (a.ele as number)) * t
      : b.ele ?? a.ele;
  return {
    lat: a.lat + (b.lat - a.lat) * t,
    lng: a.lng + (b.lng - a.lng) * t,
    ...(Number.isFinite(ele) && { ele }),
  };
}

/**
 * Climbs with at least `minGainM` of rise. A climb ends when the road drops
 * `dropM` below its highest point, so short dips on a long hill do not split
 * it. Small wobbles (GPS noise) never start or end a climb.
 */
export function findClimbs(course: Course, minGainM = 30, dropM = 10): Climb[] {
  const idx = course.points
    .map((p, i) => (Number.isFinite(p.ele) ? i : -1))
    .filter((i) => i >= 0);
  if (idx.length < 2) return [];
  const ele = (i: number) => course.points[i].ele as number;

  const climbs: Climb[] = [];
  let trough = idx[0];
  let peak = idx[0];
  const close = () => {
    const gain = ele(peak) - ele(trough);
    if (gain >= minGainM) {
      // The foot of the climb: where the road has risen a tenth of the way
      // (at least 5 m). A long, almost flat run-in is not part of the hill.
      const footEle = ele(trough) + Math.max(5, gain * 0.1);
      let foot = trough;
      for (const j of idx) {
        if (j <= trough) continue;
        if (j > peak || ele(j) >= footEle) break;
        foot = j;
      }
      climbs.push({
        startKm: course.cumKm[foot],
        endKm: course.cumKm[peak],
        gainM: Math.round(gain),
      });
    }
  };

  for (const i of idx) {
    const e = ele(i);
    if (e > ele(peak)) {
      peak = i;
    } else if (ele(peak) - e >= dropM) {
      close();
      trough = i;
      peak = i;
    } else if (e < ele(trough)) {
      trough = i;
      peak = i;
    }
  }
  close();
  return climbs;
}

/**
 * Where to take gels: every `everyKm`, plus one `climbLeadKm` before each big
 * climb. The count restarts after a climb gel, and an interval gel that would
 * fall just before a climb gel is skipped, so the runner never gets two gels
 * a few minutes apart and never waits much longer than the interval.
 */
export function planGelStops(course: Course, opts: GelPlanOptions): GelStop[] {
  const total = course.totalKm;
  const lastKm = total - NO_GEL_LAST_KM;
  if (lastKm <= NO_GEL_BEFORE_KM) return [];

  const every = opts.everyKm && opts.everyKm > 0 ? opts.everyKm : 0;
  // An interval gel this close before a climb gel is left out.
  const mergeKm = every > 0 ? Math.min(3, every / 2) : 0;

  const climbStops: GelStop[] = [];
  if (opts.beforeClimbs) {
    const lead = opts.climbLeadKm ?? 1;
    for (const climb of findClimbs(course, opts.minClimbGainM ?? 30)) {
      const km = Math.max(NO_GEL_BEFORE_KM, climb.startKm - lead);
      if (km > lastKm) continue;
      const prev = climbStops[climbStops.length - 1];
      // Two climbs back to back get one gel.
      if (prev && km - prev.km < Math.max(2, mergeKm)) continue;
      climbStops.push({ km, reason: "climb", climbGainM: climb.gainM });
    }
  }

  const stops: GelStop[] = [];
  let next = every > 0 ? Math.max(every, NO_GEL_BEFORE_KM) : Infinity;
  const fillUntil = (limitKm: number) => {
    while (next <= limitKm + 1e-9 && stops.length < MAX_GEL_STOPS) {
      stops.push({ km: Math.round(next * 1000) / 1000, reason: "interval" });
      next += every;
    }
  };
  for (const c of climbStops) {
    fillUntil(Math.min(lastKm, c.km - mergeKm));
    stops.push(c);
    if (every > 0) next = c.km + every;
  }
  fillUntil(total - noTimedGelLastKm(total));

  return sortStops(stops).slice(0, MAX_GEL_STOPS);
}

export function sortStops(stops: GelStop[]): GelStop[] {
  return [...stops].sort((a, b) => a.km - b.km);
}

/** Short names, because Garmin shows about 15 characters in Up Ahead. */
export function gelStopName(index: number, reason: GelStopReason): string {
  return reason === "climb" ? `Gel ${index + 1} hill` : `Gel ${index + 1}`;
}

/**
 * Put each stop on the course line. `planTotalKm` is the length of the
 * course the stops were planned on: when the file being written is a more
 * detailed copy of the route (a slightly different length), stops are moved
 * by the same fraction of the route, so they stay at the same place.
 */
export function placeGelStops(
  course: Course,
  stops: GelStop[],
  planTotalKm: number = course.totalKm
): PlacedGelStop[] {
  if (course.points.length < 2 || course.totalKm <= 0) return [];
  const scale = planTotalKm > 0 ? course.totalKm / planTotalKm : 1;
  return sortStops(stops)
    .slice(0, MAX_GEL_STOPS)
    .map((s, i) => {
      const km = Math.min(course.totalKm, Math.max(0, s.km * scale));
      return {
        ...pointAtKm(course, km),
        km,
        name: gelStopName(i, s.reason),
        reason: s.reason,
      };
    });
}

/** "5:30" → 5.5 minutes per km. Returns null for anything unreadable. */
export function parsePace(text: string): number | null {
  const m = text.trim().match(/^(\d{1,2})(?::(\d{1,2}))?$/);
  if (!m) return null;
  const sec = m[2] ? Number(m[2]) : 0;
  if (sec >= 60) return null;
  const pace = Number(m[1]) + sec / 60;
  return pace >= 2 && pace <= 20 ? pace : null;
}

export function formatPace(minPerKm: number): string {
  let min = Math.floor(minPerKm);
  let sec = Math.round((minPerKm - min) * 60);
  if (sec === 60) {
    min += 1;
    sec = 0;
  }
  return `${min}:${String(sec).padStart(2, "0")}`;
}
