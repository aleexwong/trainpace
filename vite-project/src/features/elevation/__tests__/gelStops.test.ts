import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DOMParser as XmlDomParser } from "@xmldom/xmldom";
import { validateXML } from "xmllint-wasm";
import { Decoder, Stream } from "@garmin/fitsdk";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { parseGpxTrackPoints, processGPXUpload } from "@/lib/gpxMetaData";
import { addWaypointsToGpx, pointsToGpx } from "../gpxExport";
import {
  MAX_GEL_STOPS,
  buildCourse,
  findClimbs,
  formatPace,
  noTimedGelLastKm,
  parsePace,
  placeGelStops,
  planGelStops,
  pointAtKm,
  type CoursePoint,
} from "../gelPlan";
import { haversineKm } from "@/lib/geo";
import { buildFitCourse, fitFilename } from "../fitCourse";

beforeAll(() => vi.stubGlobal("DOMParser", XmlDomParser));
afterAll(() => vi.unstubAllGlobals());

const GPX_XSD = readFileSync(
  fileURLToPath(new URL("./fixtures/gpx-1.1.xsd", import.meta.url)),
  "utf8"
);
async function schemaErrors(xml: string): Promise<string[]> {
  const result = await validateXML({
    xml: [{ fileName: "route.gpx", contents: xml }],
    schema: [{ fileName: "gpx.xsd", contents: GPX_XSD }],
  });
  return result.errors.map((e) => e.rawMessage);
}

/**
 * ~13.3 km heading north with a 60 m hill in the middle (Strava-style, one
 * line, with timestamps), plus ±1.5 m of GPS-style elevation noise.
 */
function stravaStyleGpx(): string {
  const pts = Array.from({ length: 1200 }, (_, i) => {
    const lat = (43.6 + i * 0.0001).toFixed(7);
    const lon = (-79.4 + Math.sin(i / 50) * 0.0005).toFixed(7);
    const noise = Math.sin(i * 1.7) * 1.5;
    const ele = (80 + 60 * Math.exp(-(((i - 600) / 150) ** 2)) + noise).toFixed(1);
    const time = new Date(Date.UTC(2026, 3, 20, 10, 0, i * 3)).toISOString();
    return `<trkpt lat="${lat}" lon="${lon}"><ele>${ele}</ele><time>${time}</time></trkpt>`;
  });
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<gpx creator="StravaGPX" version="1.1" xmlns="http://www.topografix.com/GPX/1/1">` +
    `<metadata><name>Sunday Long Run</name></metadata>` +
    `<trk><name>Sunday Long Run</name><type>running</type><trkseg>${pts.join("")}</trkseg></trk>` +
    `</gpx>\n`
  );
}

/** Shortest distance (m) from p to the course line. */
function metresFromLine(points: CoursePoint[], p: CoursePoint): number {
  let best = Infinity;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    // Flat-earth projection is fine over a few metres.
    const kx = Math.cos((a.lat * Math.PI) / 180);
    const ax = a.lng * kx, ay = a.lat, bx = b.lng * kx, by = b.lat;
    const px = p.lng * kx, py = p.lat;
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    const q = { lat: ay + t * dy, lng: (ax + t * dx) / kx };
    best = Math.min(best, haversineKm(q, p) * 1000);
  }
  return best;
}

const original = stravaStyleGpx();
const course = () => buildCourse(parseGpxTrackPoints(original));

describe("course and climbs", () => {
  it("measures the course the same way the upload does", () => {
    const up = processGPXUpload(original, "x.gpx");
    expect(course().totalKm).toBeCloseTo(up.metadata.totalDistance, 1);
  });

  it("puts a point at a distance exactly on the line", () => {
    const c = course();
    for (const km of [0.5, 3.21, 7, 12.9]) {
      const p = pointAtKm(c, km);
      expect(metresFromLine(c.points, p)).toBeLessThan(1);
    }
    expect(pointAtKm(c, -1)).toEqual(c.points[0]);
    expect(pointAtKm(c, 999)).toEqual(c.points[c.points.length - 1]);
  });

  it("finds the one 60 m hill and ignores GPS noise", () => {
    const climbs = findClimbs(course(), 30);
    expect(climbs).toHaveLength(1);
    expect(climbs[0].gainM).toBeGreaterThanOrEqual(55);
    expect(climbs[0].gainM).toBeLessThanOrEqual(65);
    // The hill is centred near km 6.7. Its foot is where it starts to rise
    // (about km 4), not the start of the run where the long run-in begins.
    expect(climbs[0].startKm).toBeGreaterThan(3.5);
    expect(climbs[0].startKm).toBeLessThan(5);
    expect(climbs[0].endKm).toBeCloseTo(6.7, 0);
    expect(findClimbs(course(), 100)).toEqual([]);
  });

  it("finds no climbs on a flat, noisy route or one without elevation", () => {
    const flat = Array.from({ length: 500 }, (_, i) => ({
      lat: 43.6 + i * 0.0002,
      lng: -79.4,
      ele: 50 + Math.sin(i) * 4,
    }));
    expect(findClimbs(buildCourse(flat), 20)).toEqual([]);
    expect(findClimbs(buildCourse(flat.map(({ lat, lng }) => ({ lat, lng }))))).toEqual([]);
  });
});

describe("planGelStops", () => {
  it("places timed stops, none in the first 2 km or near the finish", () => {
    const c = course(); // ~13.3 km: no timed gel in the last quarter (3.3 km)
    const stops = planGelStops(c, { everyKm: 4, beforeClimbs: false });
    expect(stops.map((s) => s.km)).toEqual([4, 8]);
    const tight = planGelStops(c, { everyKm: 1, beforeClimbs: false });
    expect(tight[0].km).toBe(2);
    expect(tight[tight.length - 1].km).toBeLessThanOrEqual(c.totalKm - noTimedGelLastKm(c.totalKm));
  });

  it("keeps timed gels out of the last 5 km of a marathon", () => {
    expect(noTimedGelLastKm(42.2)).toBe(5);
    expect(noTimedGelLastKm(8)).toBe(2);
    expect(noTimedGelLastKm(3)).toBe(1);
  });

  it("adds a stop 1 km before the climb and restarts the count after it", () => {
    const c = course();
    const [climb] = findClimbs(c, 30);
    const stops = planGelStops(c, { everyKm: 4, beforeClimbs: true });
    const i = stops.findIndex((s) => s.reason === "climb");
    const climbStop = stops[i];
    expect(climbStop.km).toBeCloseTo(Math.max(2, climb.startKm - 1), 5);
    expect(climbStop.climbGainM).toBe(climb.gainM);
    // No gel squeezed in just before it, and the next one is 4 km later.
    expect(climbStop.km - (stops[i - 1]?.km ?? 0)).toBeGreaterThanOrEqual(2);
    if (stops[i + 1]) expect(stops[i + 1].km - climbStop.km).toBeCloseTo(4, 2);
    // Never a gap much longer than the interval.
    const kms = [0, ...stops.map((s) => s.km), c.totalKm - 1];
    for (let k = 1; k < kms.length; k++) expect(kms[k] - kms[k - 1]).toBeLessThanOrEqual(4 + 2);
  });

  it("only climbs when the interval is off, and never too many stops", () => {
    const c = course();
    expect(planGelStops(c, { everyKm: null, beforeClimbs: true })).toHaveLength(1);
    expect(planGelStops(c, { everyKm: 0.1, beforeClimbs: false }).length).toBe(MAX_GEL_STOPS);
  });

  it("gives nothing on a route too short for gels", () => {
    const short = buildCourse([
      { lat: 43.6, lng: -79.4 },
      { lat: 43.62, lng: -79.4 },
    ]);
    expect(planGelStops(short, { everyKm: 1, beforeClimbs: true })).toEqual([]);
  });
});

describe("placeGelStops", () => {
  it("moves stops by route fraction when planned on a simplified copy", () => {
    const full = course();
    const simple = buildCourse(processGPXUpload(original, "x.gpx").displayPoints);
    const placed = placeGelStops(full, [{ km: 6, reason: "interval" }], simple.totalKm);
    expect(placed[0].km / full.totalKm).toBeCloseTo(6 / simple.totalKm, 6);
    expect(metresFromLine(full.points, placed[0])).toBeLessThan(1);
    expect(placed[0].name).toBe("Gel 1");
  });

  it("numbers stops in course order and marks hill stops", () => {
    const placed = placeGelStops(course(), [
      { km: 9, reason: "custom" },
      { km: 5, reason: "climb" },
    ]);
    expect(placed.map((p) => p.name)).toEqual(["Gel 1 hill", "Gel 2"]);
  });
});

describe("GPX with gel waypoints", () => {
  const gels = () =>
    placeGelStops(course(), [
      { km: 4, reason: "interval" },
      { km: 8, reason: "climb" },
    ]).map((s) => ({ ...s, desc: `Take a gel (${s.km} km)`, type: "energy_gel" }));

  it("stays valid GPX 1.1 for a one-line Strava file", async () => {
    const out = addWaypointsToGpx(original, gels());
    expect(await schemaErrors(out)).toEqual([]);
    expect(out.match(/<wpt /g)).toHaveLength(2);
  });

  it("stays valid for an indented file and one that already has waypoints", async () => {
    const pretty = pointsToGpx(course().points.slice(0, 900), "Pretty");
    expect(await schemaErrors(addWaypointsToGpx(pretty, gels()))).toEqual([]);

    const withWpt = original.replace(
      "</metadata>",
      `</metadata><wpt lat="43.61" lon="-79.4"><name>Start</name></wpt>`
    );
    const out = addWaypointsToGpx(withWpt, gels());
    expect(await schemaErrors(out)).toEqual([]);
    expect(out.match(/<wpt /g)).toHaveLength(3);
  });

  it("does not change the track: re-upload gives the same route", () => {
    const before = processGPXUpload(original, "a.gpx").metadata;
    const after = processGPXUpload(addWaypointsToGpx(original, gels()), "a.gpx").metadata;
    expect(after).toEqual(before);
  });

  it("keeps each waypoint on the course line (Garmin uses about 35 m)", () => {
    const doc = new XmlDomParser().parseFromString(
      addWaypointsToGpx(original, gels()),
      "text/xml"
    );
    const wpts = Array.from(doc.getElementsByTagName("wpt"));
    for (const w of wpts) {
      const p = { lat: Number(w.getAttribute("lat")), lng: Number(w.getAttribute("lon")) };
      expect(metresFromLine(course().points, p)).toBeLessThan(1);
    }
    expect(wpts[0].getElementsByTagName("type")[0].textContent).toBe("energy_gel");
  });

  it("escapes names", async () => {
    const out = addWaypointsToGpx(original, [{ lat: 43.61, lng: -79.4, name: `A & <B>` }]);
    expect(await schemaErrors(out)).toEqual([]);
    expect(out).toContain("A &amp; &lt;B&gt;");
  });

  it("returns the file unchanged when there are no stops", () => {
    expect(addWaypointsToGpx(original, [])).toBe(original);
  });
});

describe("FIT course (decoded with Garmin's own FIT SDK)", () => {
  const decode = (bytes: Uint8Array) => {
    const check = new Decoder(Stream.fromByteArray(Array.from(bytes)));
    expect(check.isFIT()).toBe(true);
    expect(check.checkIntegrity()).toBe(true);
    const { messages, errors } = new Decoder(Stream.fromByteArray(Array.from(bytes))).read();
    expect(errors).toEqual([]);
    return messages;
  };

  it("writes a valid course with energy-gel course points at the right distance", () => {
    const c = course();
    const placed = placeGelStops(c, [
      { km: 4, reason: "interval" },
      { km: 8.5, reason: "climb" },
    ]);
    const msgs = decode(
      buildFitCourse(c, placed, {
        name: "Sunday Long Run",
        paceMinPerKm: 5,
        createdAt: new Date("2026-12-11T00:00:00Z"),
      })
    );

    expect(msgs.fileIdMesgs![0].type).toBe("course");
    expect(msgs.courseMesgs![0]).toMatchObject({ sport: "running", name: "Sunday Long Run" });
    expect(msgs.recordMesgs!).toHaveLength(c.points.length);
    expect(msgs.lapMesgs![0].totalDistance).toBeCloseTo(c.totalKm * 1000, 0);
    expect(msgs.eventMesgs!.map((e) => e.eventType)).toEqual([
      "start",
      "stopDisableAll",
    ]);

    const cps = msgs.coursePointMesgs!;
    expect(cps).toHaveLength(2);
    expect(cps.map((p) => p.type)).toEqual(["energyGel", "energyGel"]);
    expect(cps.map((p) => p.name)).toEqual(["Gel 1", "Gel 2 hill"]);
    expect(cps[0].distance).toBeCloseTo(4000, 0);
    expect(cps[1].distance).toBeCloseTo(8500, 0);

    // At 5:00/km, 4 km is 20 minutes after the start.
    const ms = (t: unknown) => (t instanceof Date ? t.getTime() : Number(t));
    const start = ms(msgs.recordMesgs![0].timestamp);
    expect((ms(cps[0].timestamp) - start) / 60000).toBeCloseTo(20, 1);

    // The course point sits where the records are at the same distance.
    const toDeg = (s: number) => (s * 180) / 2 ** 31;
    const p = { lat: toDeg(cps[1].positionLat!), lng: toDeg(cps[1].positionLong!) };
    expect(metresFromLine(c.points, p)).toBeLessThan(1);

    // Records keep the elevation (within the FIT 0.2 m resolution).
    expect(msgs.recordMesgs![600].altitude).toBeCloseTo(c.points[600].ele as number, 0);
  });

  it("cuts long names to fit without breaking characters", () => {
    const c = course();
    const msgs = decode(
      buildFitCourse(c, [], { name: "Zürich – Ein sehr langer Lauf am Seeufer entlang", paceMinPerKm: 6 })
    );
    const name = msgs.courseMesgs![0].name ?? "";
    expect(name.startsWith("Zürich – Ein")).toBe(true);
    expect(new TextEncoder().encode(name).length).toBeLessThan(32);
    expect(msgs.coursePointMesgs ?? []).toEqual([]);
  });

  it("names the file .fit", () => {
    expect(fitFilename("Boston-Marathon.gpx")).toBe("Boston-Marathon.fit");
  });
});

describe("pace", () => {
  it.each([
    ["5:30", 5.5],
    ["6", 6],
    [" 4:05 ", 4 + 5 / 60],
    ["5:75", null],
    ["fast", null],
    ["1:00", null],
  ])("%j → %s", (text, pace) => {
    const got = parsePace(text);
    if (pace === null) expect(got).toBeNull();
    else expect(got).toBeCloseTo(pace, 6);
  });
  it("formats back", () => {
    expect(formatPace(5.5)).toBe("5:30");
    expect(formatPace(4.999)).toBe("5:00");
  });
});
