import { gpx } from "@tmcw/togeojson";
import type { Feature, LineString, MultiLineString, Position } from "geojson";

type GpxPoint = { lat: number; lng: number; ele?: number };

export type GPXMetadata = {
  routeName: string;
  totalDistance: number;
  elevationGain: number;
  maxElevation: number | null;
  minElevation: number | null;
  pointCount: number;
  bounds: { minLat: number; maxLat: number; minLng: number; maxLng: number };
  hasElevationData: boolean;
};

/**
 * The route's lines, as [lon, lat, ele?] positions, one array per segment.
 *
 * Parsing is done by @tmcw/togeojson, which reads tracks (`<trk>`), routes
 * (`<rte>`, which some route planners export instead of a track) and
 * multi-segment tracks. Tracks win when a file has both, because a file that
 * holds both usually describes the same course twice.
 */
function parseGPXSegments(doc: Document): { name: string | null; segments: Position[][] } {
  const lines = gpx(doc).features.filter(
    (f): f is Feature<LineString | MultiLineString> =>
      f.geometry?.type === "LineString" || f.geometry?.type === "MultiLineString"
  );
  const tracks = lines.filter((f) => f.properties?._gpxType === "trk");
  const chosen = tracks.length > 0 ? tracks : lines;

  const segments = chosen.flatMap((f) =>
    f.geometry.type === "LineString" ? [f.geometry.coordinates] : f.geometry.coordinates
  );
  const name = chosen.find((f) => f.properties?.name)?.properties?.name ?? null;
  return { name: typeof name === "string" ? name.trim() || null : null, segments };
}

/** `<metadata><name>`, read without CSS selectors so it also works outside a browser. */
function metadataName(doc: Document): string | null {
  const metadata = doc.getElementsByTagName("metadata")[0];
  const name = metadata?.getElementsByTagName("name")[0]?.textContent?.trim();
  return name || null;
}

/** Great-circle distance in km between two [lon, lat] positions. */
function haversineKm(a: Position, b: Position): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export { ELEVATION_NOISE_THRESHOLD_M, elevationGainWithThreshold } from "./elevationGain";
import { elevationGainWithThreshold } from "./elevationGain";

/** The name is saved in the route's Firestore document, which has a size limit. */
const MAX_ROUTE_NAME_LENGTH = 200;

function extractGPXMetadata(
  doc: Document,
  parsed: { name: string | null; segments: Position[][] },
  filename?: string
): GPXMetadata {
  const fallbackName = filename
    ? filename.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ") // Clean up filename
    : "Unnamed Route";

  const routeName =
    parsed.name ||
    metadataName(doc) ||
    fallbackName;

  const pointCount = parsed.segments.reduce((n, seg) => n + seg.length, 0);
  if (pointCount === 0) {
    throw new Error(
      "No track or route points found. Export the route as a track or route and try again."
    );
  }

  let minLat = Infinity,
    maxLat = -Infinity;
  let minLng = Infinity,
    maxLng = -Infinity;
  let totalDistance = 0;
  let maxElevation = -Infinity;
  let minElevation = Infinity;
  const elevations: number[] = [];

  for (const segment of parsed.segments) {
    // Distance stops at a segment break: the gap is a pause in the recording.
    for (let i = 1; i < segment.length; i++) {
      totalDistance += haversineKm(segment[i - 1], segment[i]);
    }

    for (const [lng, lat, ele] of segment) {
      minLat = Math.min(minLat, lat);
      maxLat = Math.max(maxLat, lat);
      minLng = Math.min(minLng, lng);
      maxLng = Math.max(maxLng, lng);

      if (ele !== undefined && Number.isFinite(ele)) {
        elevations.push(ele);
        maxElevation = Math.max(maxElevation, ele);
        minElevation = Math.min(minElevation, ele);
      }
    }
  }

  return {
    routeName: routeName.slice(0, MAX_ROUTE_NAME_LENGTH),
    totalDistance: Math.round(totalDistance * 10) / 10,
    elevationGain: Math.round(elevationGainWithThreshold(elevations)),
    maxElevation: maxElevation > -Infinity ? Math.round(maxElevation) : null,
    minElevation: minElevation < Infinity ? Math.round(minElevation) : null,
    pointCount,
    bounds: { minLat, maxLat, minLng, maxLng },
    hasElevationData: maxElevation > -Infinity,
  };
}

function toGpxPoints(segments: Position[][]): GpxPoint[] {
  return segments.flat().map(([lng, lat, ele]) => ({
    lat,
    lng,
    ...(ele !== undefined && Number.isFinite(ele) && { ele }),
  }));
}

/** Distance, in degrees, from `p` to the line between `a` and `b`. */
function distanceToSegment(p: GpxPoint, a: GpxPoint, b: GpxPoint): number {
  const dLat = b.lat - a.lat;
  const dLng = b.lng - a.lng;
  const lenSq = dLat * dLat + dLng * dLng;
  const along =
    lenSq === 0 ? 0 : ((p.lat - a.lat) * dLat + (p.lng - a.lng) * dLng) / lenSq;
  const t = Math.max(0, Math.min(1, along));
  return Math.hypot(p.lat - (a.lat + t * dLat), p.lng - (a.lng + t * dLng));
}

/**
 * Douglas-Peucker with its own stack: a zigzag track recurses once per point,
 * which overflowed the call stack at 10,000 points.
 */
function douglasPeucker(points: GpxPoint[], tolerance: number): GpxPoint[] {
  if (points.length <= 2) return points;

  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const ranges: Array<[number, number]> = [[0, points.length - 1]];

  for (let range = ranges.pop(); range; range = ranges.pop()) {
    const [start, end] = range;
    let maxDistance = 0;
    let maxIndex = 0;
    for (let i = start + 1; i < end; i++) {
      const distance = distanceToSegment(points[i], points[start], points[end]);
      if (distance > maxDistance) {
        maxDistance = distance;
        maxIndex = i;
      }
    }
    if (maxDistance > tolerance) {
      keep[maxIndex] = 1;
      ranges.push([start, maxIndex], [maxIndex, end]);
    }
  }

  return points.filter((_, i) => keep[i]);
}

/** At most `max` points, evenly spread, always with both ends of the route. */
function sampleEvenly(points: GpxPoint[], max: number): GpxPoint[] {
  if (points.length <= max) return points;
  const step = (points.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => points[Math.round(i * step)]);
}

/**
 * Douglas-Peucker is O(n²) on noisy tracks: 150,000 points froze the tab for
 * 30 s. The map outline needs 300 points, so thinning first costs nothing
 * visible. Distance and elevation are still measured on every point.
 */
const MAX_POINTS_TO_SIMPLIFY = 5000;

function simplifyToMaxPoints(
  allPoints: GpxPoint[],
  maxPoints: number
): GpxPoint[] {
  if (allPoints.length <= maxPoints) return allPoints;

  const points = sampleEvenly(allPoints, MAX_POINTS_TO_SIMPLIFY);
  let tolerance = 0.0001;
  let simplified = douglasPeucker(points, tolerance);

  while (simplified.length > maxPoints && tolerance < 0.01) {
    tolerance *= 1.5;
    simplified = douglasPeucker(points, tolerance);
  }

  return sampleEvenly(simplified, maxPoints);
}

/** A point outside the globe, or the exact 0,0 a GPS writes with no signal. */
function isBadPosition(lat: number, lng: number): boolean {
  return !(Math.abs(lat) <= 90 && Math.abs(lng) <= 180) || (lat === 0 && lng === 0);
}

/**
 * The GPX text without unusable track and route points. One stray 0,0 point
 * adds thousands of km, so it is removed from the text itself: the analysis
 * API, the saved copy and the watch download all read that text.
 */
export function removeBadPoints(gpxContent: string): string {
  const doc = new DOMParser().parseFromString(gpxContent, "text/xml");
  const bad = ["trkpt", "rtept"]
    .flatMap((tag) => Array.from(doc.getElementsByTagName(tag)))
    .filter((el) =>
      isBadPosition(
        parseFloat(el.getAttribute("lat") ?? ""),
        parseFloat(el.getAttribute("lon") ?? "")
      )
    );
  if (bad.length === 0) return gpxContent;
  bad.forEach((el) => el.parentNode?.removeChild(el));
  return new XMLSerializer().serializeToString(doc);
}

export function processGPXUpload(
  gpxContent: string,
  filename?: string
): {
  original: string;
  displayPoints: GpxPoint[];
  thumbnailPoints: GpxPoint[];
  metadata: GPXMetadata;
} {
  const doc = new DOMParser().parseFromString(gpxContent, "text/xml");
  const parsed = parseGPXSegments(doc);
  const metadata = extractGPXMetadata(doc, parsed, filename);
  const allPoints = toGpxPoints(parsed.segments);

  return {
    original: gpxContent,
    displayPoints: simplifyToMaxPoints(allPoints, 300),
    thumbnailPoints: simplifyToMaxPoints(allPoints, 50),
    metadata,
  };
}

/**
 * Every track (or route) point in a GPX file, in order, at full density.
 * Segments are joined, because a watch follows the course as one line.
 */
export function parseGpxTrackPoints(gpxContent: string): GpxPoint[] {
  const doc = new DOMParser().parseFromString(gpxContent, "text/xml");
  return toGpxPoints(parseGPXSegments(doc).segments);
}
