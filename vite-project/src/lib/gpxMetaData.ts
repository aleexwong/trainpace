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

/**
 * Climbs smaller than this (metres) are treated as GPS/barometer noise.
 * Adding up every tiny rise counts jitter as climbing: on a noisy recording
 * that can double or triple the real gain. 3 m is in the usual 2–5 m range
 * that watch makers and route sites use.
 */
export const ELEVATION_NOISE_THRESHOLD_M = 3;

/**
 * Total climb in metres, ignoring rises smaller than `threshold`.
 *
 * Hysteresis: keeps a reference elevation that only moves when the route has
 * gone at least `threshold` up or down from it. A rise of `threshold` or more
 * is counted and moves the reference up; a drop of `threshold` or more moves
 * it down. Smaller wobbles in either direction move nothing, so a long climb
 * made of many small steps still counts in full, but ±1–2 m of jitter never
 * adds anything. (Letting the reference follow every small dip would measure
 * each climb from the bottom of a wobble and count the noise again.)
 */
export function elevationGainWithThreshold(
  elevations: number[],
  threshold: number = ELEVATION_NOISE_THRESHOLD_M
): number {
  if (elevations.length === 0) return 0;
  let gain = 0;
  let reference = elevations[0];
  for (const ele of elevations) {
    if (ele - reference >= threshold) {
      gain += ele - reference;
      reference = ele;
    } else if (reference - ele >= threshold) {
      reference = ele;
    }
  }
  return gain;
}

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
    throw new Error("No track or route points found");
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
    routeName,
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

function douglasPeucker(points: GpxPoint[], tolerance: number): GpxPoint[] {
  if (points.length <= 2) return points;

  const perpendicularDistance = (
    point: GpxPoint,
    lineStart: GpxPoint,
    lineEnd: GpxPoint
  ): number => {
    const A = point.lat - lineStart.lat;
    const B = point.lng - lineStart.lng;
    const C = lineEnd.lat - lineStart.lat;
    const D = lineEnd.lng - lineStart.lng;

    const dot = A * C + B * D;
    const lenSq = C * C + D * D;

    if (lenSq === 0) return Math.sqrt(A * A + B * B);

    const param = dot / lenSq;
    let xx, yy;

    if (param < 0) {
      xx = lineStart.lat;
      yy = lineStart.lng;
    } else if (param > 1) {
      xx = lineEnd.lat;
      yy = lineEnd.lng;
    } else {
      xx = lineStart.lat + param * C;
      yy = lineStart.lng + param * D;
    }

    const dx = point.lat - xx;
    const dy = point.lng - yy;
    return Math.sqrt(dx * dx + dy * dy);
  };

  let maxDistance = 0;
  let maxIndex = 0;

  for (let i = 1; i < points.length - 1; i++) {
    const distance = perpendicularDistance(
      points[i],
      points[0],
      points[points.length - 1]
    );
    if (distance > maxDistance) {
      maxDistance = distance;
      maxIndex = i;
    }
  }

  if (maxDistance > tolerance) {
    const left = douglasPeucker(points.slice(0, maxIndex + 1), tolerance);
    const right = douglasPeucker(points.slice(maxIndex), tolerance);
    return left.slice(0, -1).concat(right);
  } else {
    return [points[0], points[points.length - 1]];
  }
}

function simplifyToMaxPoints(
  points: GpxPoint[],
  maxPoints: number
): GpxPoint[] {
  if (points.length <= maxPoints) return points;

  let tolerance = 0.0001;
  let simplified = douglasPeucker(points, tolerance);

  while (simplified.length > maxPoints && tolerance < 0.01) {
    tolerance *= 1.5;
    simplified = douglasPeucker(points, tolerance);
  }

  if (simplified.length > maxPoints) {
    const step = Math.floor(points.length / maxPoints);
    simplified = points.filter((_, index) => index % step === 0);
    simplified = simplified.slice(0, maxPoints);

    // Force the route's true endpoints (the slice above can otherwise omit the last point)
    if (simplified.length >= 2) {
      simplified[0] = points[0];
      simplified[simplified.length - 1] = points[points.length - 1];
    } else if (simplified.length === 1) {
      simplified[0] = points[0];
    }
  }

  return simplified;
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
