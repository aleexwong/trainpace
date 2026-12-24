/**
 * GPX export — getting an analysed route back out as a .gpx file, so a runner
 * can load it onto a watch (Garmin, COROS, Suunto, Apple Watch apps).
 *
 * The original file is always preferred: it is byte-for-byte what the runner
 * uploaded, with full point density and any names/waypoints intact. Only when
 * no copy of the original can be found do we rebuild a GPX from the route's
 * stored display points (max ~300 points), and the caller is told so.
 */

export type ExportPoint = { lat: number; lng: number; ele?: number };

export interface GpxSources {
  /** Text already in memory (fresh upload, or a shared route that missed the cache). */
  gpxText?: string | null;
  /** Content stored on the Firestore doc for files under 1 MB. */
  content?: string | null;
  /** Reads the original from Firebase Storage. Only called when needed. */
  loadFromStorage?: (() => Promise<string>) | null;
  /** Last resort: the route's simplified display points. */
  displayPoints?: ExportPoint[] | null;
  /** Route name, used as the <trk><name> when rebuilding. */
  name?: string | null;
}

export interface ResolvedGpx {
  text: string;
  /** true when the file was rebuilt from simplified points, not the original. */
  simplified: boolean;
}

/** A cheap check that a string is a GPX file with at least one point in it. */
export function isUsableGpx(text: string | null | undefined): text is string {
  if (!text || text.length < 10) return false;
  return /<gpx[\s>]/i.test(text) && /<(trkpt|rtept)\s/i.test(text);
}

/**
 * A safe download filename ending in `.gpx`.
 * "Boston Marathon 2026.gpx" → "Boston-Marathon-2026.gpx".
 */
export function gpxFilename(name: string | null | undefined): string {
  const base = (name ?? "")
    .trim()
    .replace(/\.gpx$/i, "")
    .replace(/[^\p{L}\p{N}._-]+/gu, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, 80);
  return `${base || "trainpace-route"}.gpx`;
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function isValidPoint(p: ExportPoint): boolean {
  return (
    Number.isFinite(p.lat) &&
    Number.isFinite(p.lng) &&
    Math.abs(p.lat) <= 90 &&
    Math.abs(p.lng) <= 180
  );
}

/**
 * Build a GPX 1.1 track from a list of points. Watch apps import a single
 * <trk> as a course; the <trk><name> becomes the course name on Garmin.
 */
export function pointsToGpx(points: ExportPoint[], name?: string | null): string {
  const valid = points.filter(isValidPoint);
  const routeName = escapeXml((name ?? "").trim() || "TrainPace route");
  const trkpts = valid
    .map((p) => {
      const ele = Number.isFinite(p.ele) ? `<ele>${(p.ele as number).toFixed(1)}</ele>` : "";
      return `      <trkpt lat="${p.lat.toFixed(6)}" lon="${p.lng.toFixed(6)}">${ele}</trkpt>`;
    })
    .join("\n");

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<gpx version="1.1" creator="TrainPace https://trainpace.com" xmlns="http://www.topografix.com/GPX/1/1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">`,
    `  <metadata><name>${routeName}</name></metadata>`,
    `  <trk>`,
    `    <name>${routeName}</name>`,
    `    <type>running</type>`,
    `    <trkseg>`,
    trkpts,
    `    </trkseg>`,
    `  </trk>`,
    `</gpx>`,
    ``,
  ].join("\n");
}

/**
 * Find the best GPX we can offer for download, in order: text in memory,
 * Firestore content, the original in Storage, then a rebuild from display
 * points. Throws only when every source is empty or broken.
 */
export async function resolveGpxForDownload(sources: GpxSources): Promise<ResolvedGpx> {
  if (isUsableGpx(sources.gpxText)) return { text: sources.gpxText, simplified: false };
  if (isUsableGpx(sources.content)) return { text: sources.content, simplified: false };

  if (sources.loadFromStorage) {
    try {
      const text = await sources.loadFromStorage();
      if (isUsableGpx(text)) return { text, simplified: false };
    } catch (err) {
      console.warn("GPX download: could not read the original from storage", err);
    }
  }

  const pts = (sources.displayPoints ?? []).filter(isValidPoint);
  if (pts.length >= 2) {
    return { text: pointsToGpx(pts, sources.name), simplified: true };
  }

  throw new Error("No GPX data is available for this route.");
}

/** A waypoint to add to a GPX file, such as a gel stop. */
export interface GpxWaypoint {
  lat: number;
  lng: number;
  ele?: number;
  name: string;
  /** Longer text. Garmin Connect shows it as the course point note. */
  desc?: string;
  /** GPX <type>. "energy_gel" matches the FIT course point type name. */
  type?: string;
  /** GPX <sym> (the icon name some apps read). */
  sym?: string;
}

function waypointXml(w: GpxWaypoint): string {
  const ele = Number.isFinite(w.ele) ? `<ele>${(w.ele as number).toFixed(1)}</ele>` : "";
  // Child order is fixed by the GPX schema: ele, name, cmt, desc, sym, type.
  return (
    `  <wpt lat="${w.lat.toFixed(6)}" lon="${w.lng.toFixed(6)}">` +
    ele +
    `<name>${escapeXml(w.name)}</name>` +
    (w.desc ? `<cmt>${escapeXml(w.desc)}</cmt><desc>${escapeXml(w.desc)}</desc>` : "") +
    (w.sym ? `<sym>${escapeXml(w.sym)}</sym>` : "") +
    (w.type ? `<type>${escapeXml(w.type)}</type>` : "") +
    `</wpt>`
  );
}

/**
 * Add waypoints to a GPX file without touching anything else in it. The GPX
 * schema wants all <wpt> before any <rte> or <trk>, so they go in front of
 * the first of those (after <metadata>, which always comes first).
 */
export function addWaypointsToGpx(gpxText: string, waypoints: GpxWaypoint[]): string {
  const valid = waypoints.filter(isValidPoint);
  if (valid.length === 0) return gpxText;
  const block = valid.map(waypointXml).join("\n") + "\n";

  const first = gpxText.search(/<(wpt|rte|trk)[\s>]/);
  if (first >= 0) {
    // Keep the existing indentation of the line we insert in front of.
    const lineStart = gpxText.lastIndexOf("\n", first) + 1;
    const at = /^\s*$/.test(gpxText.slice(lineStart, first)) ? lineStart : first;
    return gpxText.slice(0, at) + block + gpxText.slice(at);
  }
  const close = gpxText.lastIndexOf("</gpx>");
  if (close < 0) throw new Error("Not a GPX file");
  return gpxText.slice(0, close) + block + gpxText.slice(close);
}
