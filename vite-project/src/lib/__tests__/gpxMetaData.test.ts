import { DOMParser as XmlDomParser, XMLSerializer as XmlDomSerializer } from "@xmldom/xmldom";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  ELEVATION_NOISE_THRESHOLD_M,
  elevationGainWithThreshold,
  processGPXUpload,
  removeBadPoints,
} from "../gpxMetaData";

// Vitest runs in Node, which has no DOMParser. xmldom is enough for GPX.
beforeAll(() => {
  vi.stubGlobal("DOMParser", XmlDomParser);
  vi.stubGlobal("XMLSerializer", XmlDomSerializer);
});
afterAll(() => vi.unstubAllGlobals());

// ── GPX builders ───────────────────────────────────────────────────────────

type Pt = { lat: number; lon: number; ele?: number };

/** Points heading due north from (lat0, lon), 0.001° apart (≈ 111 m). */
function line(n: number, lat0 = 43.6, ele?: (i: number) => number | undefined): Pt[] {
  return Array.from({ length: n }, (_, i) => ({
    lat: +(lat0 + i * 0.001).toFixed(6),
    lon: -79.4,
    ele: ele?.(i),
  }));
}

const pt = (tag: string, p: Pt) =>
  `<${tag} lat="${p.lat}" lon="${p.lon}">${p.ele === undefined ? "" : `<ele>${p.ele}</ele>`}</${tag}>`;

const trkseg = (pts: Pt[]) => `<trkseg>${pts.map((p) => pt("trkpt", p)).join("")}</trkseg>`;

function gpx(body: string, metadataName?: string): string {
  const meta = metadataName ? `<metadata><name>${metadataName}</name></metadata>` : "";
  return (
    `<?xml version="1.0" encoding="UTF-8"?>` +
    `<gpx version="1.1" creator="StravaGPX" xmlns="http://www.topografix.com/GPX/1/1">${meta}${body}</gpx>`
  );
}

const track = (pts: Pt[], name?: string) =>
  `<trk>${name ? `<name>${name}</name>` : ""}${trkseg(pts)}</trk>`;

const route = (pts: Pt[], name?: string) =>
  `<rte>${name ? `<name>${name}</name>` : ""}${pts.map((p) => pt("rtept", p)).join("")}</rte>`;

/** 0.1° of latitude along a meridian, in km (the haversine result, rounded as the app rounds it). */
const KM_PER_100_STEPS = 11.1;

// ── Elevation gain ─────────────────────────────────────────────────────────

describe("elevationGainWithThreshold", () => {
  it("counts a steady climb made of small steps", () => {
    const climb = Array.from({ length: 101 }, (_, i) => i); // 0 → 100 m in 1 m steps
    const gain = elevationGainWithThreshold(climb);
    // The last partial step (< threshold) at the top is not counted.
    expect(gain).toBeGreaterThan(100 - ELEVATION_NOISE_THRESHOLD_M);
    expect(gain).toBeLessThanOrEqual(100);
  });

  it("ignores jitter on flat ground", () => {
    const flat = Array.from({ length: 500 }, (_, i) => 50 + (i % 2 === 0 ? 1.4 : -1.4));
    expect(elevationGainWithThreshold(flat)).toBe(0);
  });

  it("does not count noise on a climb as extra climbing", () => {
    // 100 m real climb with ±1 m GPS jitter on every point.
    const noisy = Array.from({ length: 1001 }, (_, i) => i / 10 + (i % 2 === 0 ? 1 : -1));
    const naive = noisy.slice(1).reduce((sum, e, i) => sum + Math.max(0, e - noisy[i]), 0);
    expect(naive).toBeGreaterThan(1000); // what the old code reported
    expect(elevationGainWithThreshold(noisy)).toBeGreaterThan(95);
    expect(elevationGainWithThreshold(noisy)).toBeLessThan(105);
  });

  it("counts each real hill on a rolling course, and no descent", () => {
    // Three 20 m hills: up 20, down 20, three times.
    const hills = [0, 10, 20, 10, 0, 10, 20, 10, 0, 10, 20, 10, 0];
    expect(elevationGainWithThreshold(hills)).toBe(60);
    expect(elevationGainWithThreshold([100, 80, 60, 40])).toBe(0);
  });

  it("handles empty and single-point input", () => {
    expect(elevationGainWithThreshold([])).toBe(0);
    expect(elevationGainWithThreshold([42])).toBe(0);
  });
});

// ── processGPXUpload ───────────────────────────────────────────────────────

describe("processGPXUpload", () => {
  it("reads a normal single-track file", () => {
    const pts = line(101, 43.6, (i) => 100 + i); // climbs 100 m
    const { metadata } = processGPXUpload(gpx(track(pts, "Morning Run")), "run.gpx");

    expect(metadata.routeName).toBe("Morning Run");
    expect(metadata.pointCount).toBe(101);
    expect(metadata.totalDistance).toBeCloseTo(KM_PER_100_STEPS, 1);
    expect(metadata.elevationGain).toBe(99);
    expect(metadata.minElevation).toBe(100);
    expect(metadata.maxElevation).toBe(200);
    expect(metadata.hasElevationData).toBe(true);
    expect(metadata.bounds).toEqual({ minLat: 43.6, maxLat: 43.7, minLng: -79.4, maxLng: -79.4 });
  });

  it("reads a route-only file (<rte>), as exported by route planners", () => {
    const { metadata, displayPoints } = processGPXUpload(gpx(route(line(101), "Planned Route")));
    expect(metadata.routeName).toBe("Planned Route");
    expect(metadata.pointCount).toBe(101);
    expect(metadata.totalDistance).toBeCloseTo(KM_PER_100_STEPS, 1);
    expect(displayPoints.length).toBeGreaterThan(1);
  });

  it("prefers the track when a file holds both a track and a route", () => {
    const file = gpx(track(line(101), "The Track") + route(line(51), "The Route"));
    const { metadata } = processGPXUpload(file);
    expect(metadata.routeName).toBe("The Track");
    expect(metadata.pointCount).toBe(101);
  });

  it("does not count the gap between paused segments as distance", () => {
    // Two 10 km segments with a ~22 km jump between them.
    const file = gpx(`<trk>${trkseg(line(101, 43.6))}${trkseg(line(101, 43.9))}</trk>`);
    const { metadata } = processGPXUpload(file);
    expect(metadata.pointCount).toBe(202);
    expect(metadata.totalDistance).toBeCloseTo(2 * KM_PER_100_STEPS, 1);
  });

  it("works when some points have no elevation", () => {
    const pts = line(31, 43.6, (i) => (i % 3 === 0 ? undefined : 100 + i));
    const { metadata, displayPoints } = processGPXUpload(gpx(track(pts)));
    expect(metadata.hasElevationData).toBe(true);
    expect(metadata.minElevation).toBe(101);
    expect(metadata.maxElevation).toBe(129);
    expect(displayPoints[0]).toEqual({ lat: 43.6, lng: -79.4 }); // no `ele` key
  });

  it("reports no elevation data when the file has none", () => {
    const { metadata } = processGPXUpload(gpx(track(line(10))));
    expect(metadata.hasElevationData).toBe(false);
    expect(metadata.elevationGain).toBe(0);
    expect(metadata.minElevation).toBeNull();
    expect(metadata.maxElevation).toBeNull();
  });

  it("falls back from track name to metadata name to file name", () => {
    expect(processGPXUpload(gpx(track(line(5)), "Meta Name")).metadata.routeName).toBe("Meta Name");
    expect(processGPXUpload(gpx(track(line(5))), "my_long-run.gpx").metadata.routeName).toBe("my long run");
    expect(processGPXUpload(gpx(track(line(5)))).metadata.routeName).toBe("Unnamed Route");
  });

  it("throws when the file has no track or route points", () => {
    expect(() => processGPXUpload(gpx(`<wpt lat="1" lon="2"></wpt>`))).toThrow(/No track or route points/);
  });

  it("simplifies long routes for the maps and keeps both ends", () => {
    // A zig-zag so the simplifier can't drop everything down to two points.
    const pts = line(5000).map((p, i) => ({ ...p, lon: -79.4 + Math.sin(i / 20) * 0.01 }));
    const { displayPoints, thumbnailPoints, original } = processGPXUpload(gpx(track(pts)));

    expect(displayPoints.length).toBeLessThanOrEqual(300);
    expect(thumbnailPoints.length).toBeLessThanOrEqual(50);
    for (const simplified of [displayPoints, thumbnailPoints]) {
      expect(simplified[0]).toMatchObject({ lat: pts[0].lat, lng: pts[0].lon });
      expect(simplified.at(-1)).toMatchObject({ lat: pts.at(-1)!.lat, lng: pts.at(-1)!.lon });
    }
    expect(original).toContain("<gpx");
  });
});

describe("hostile uploads", () => {
  it("simplifies dense zigzag and spiral tracks quickly, without a stack overflow", () => {
    const n = 40_000;
    const shapes: Array<(i: number) => Pt> = [
      (i) => ({ lat: +(40 + i * 1e-6).toFixed(6), lon: i % 2 ? -70.05 : -70 }),
      (i) => ({ lat: 40 + Math.sin(i / 60) * i * 3e-7, lon: -70 + Math.cos(i / 60) * i * 3e-7 }),
    ];
    for (const shape of shapes) {
      const pts = Array.from({ length: n }, (_, i) => shape(i));
      const { displayPoints, metadata } = processGPXUpload(gpx(track(pts)));
      expect(metadata.pointCount).toBe(n);
      expect(displayPoints.length).toBeLessThanOrEqual(300);
      expect(displayPoints.at(-1)).toMatchObject({ lat: pts[n - 1].lat, lng: pts[n - 1].lon });
    }
  }, 20_000);

  it("limits the length of the route name", () => {
    expect(processGPXUpload(gpx(track(line(5), "N".repeat(5000)))).metadata.routeName).toHaveLength(200);
  });
});

describe("removeBadPoints", () => {
  const bad = [
    `<trkpt lat="0" lon="0"></trkpt>`,
    `<trkpt lat="500" lon="10"></trkpt>`,
    `<trkpt lat="10" lon="900"></trkpt>`,
    `<trkpt lat="1e999" lon="10"></trkpt>`,
    `<trkpt lat="abc" lon="10"></trkpt>`,
    `<trkpt lon="10"></trkpt>`,
  ].join("");

  it("drops unusable points and leaves the rest of the route", () => {
    const clean = gpx(track(line(101)));
    const cleaned = removeBadPoints(clean.replace("</trkpt>", `</trkpt>${bad}`));
    const { metadata } = processGPXUpload(cleaned);
    expect(metadata.pointCount).toBe(101);
    expect(metadata.totalDistance).toBe(KM_PER_100_STEPS);
  });

  it("returns a good file unchanged, including one on the equator", () => {
    const good = gpx(track([{ lat: 0, lon: 32.5 }, { lat: 0, lon: 32.6 }]));
    expect(removeBadPoints(good)).toBe(good);
  });
});
