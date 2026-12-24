import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DOMParser as XmlDomParser } from "@xmldom/xmldom";
import { validateXML } from "xmllint-wasm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { processGPXUpload } from "@/lib/gpxMetaData";
import {
  gpxFilename,
  isUsableGpx,
  pointsToGpx,
  resolveGpxForDownload,
  type ExportPoint,
} from "../gpxExport";

// Vitest runs in Node, which has no DOMParser. xmldom is enough for GPX.
beforeAll(() => vi.stubGlobal("DOMParser", XmlDomParser));
afterAll(() => vi.unstubAllGlobals());

// The official GPX 1.1 schema from topografix.com, kept in the repo so the
// test runs offline and in CI.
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
 * An "uploaded" file shaped like a Strava export: 1,200 points heading north
 * over ~13 km, with one 60 m hill in the middle and per-point timestamps.
 */
function stravaStyleGpx(): string {
  const pts = Array.from({ length: 1200 }, (_, i) => {
    const lat = (43.6 + i * 0.0001).toFixed(7);
    const lon = (-79.4 + Math.sin(i / 50) * 0.0005).toFixed(7);
    const ele = (80 + 60 * Math.exp(-(((i - 600) / 150) ** 2))).toFixed(1);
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

const firstLast = (pts: ExportPoint[]) => [pts[0], pts[pts.length - 1]];

describe("schema check", () => {
  // Proves the validator is really checking, so an empty error list means something.
  it("rejects a file a watch app would refuse", async () => {
    const bad = pointsToGpx([{ lat: 1, lng: 1 }], "x").replace('lat="1.000000"', 'lat="200"');
    expect((await schemaErrors(bad)).join("\n")).toMatch(/lat/);
    expect(await schemaErrors(`<gpx version="1.1"><trk/></gpx>`)).not.toEqual([]);
  });
});

describe("pointsToGpx", () => {
  const points: ExportPoint[] = [
    { lat: 43.6, lng: -79.4, ele: 80 },
    { lat: 43.61, lng: -79.39, ele: 95.25 },
    { lat: 43.62, lng: -79.38 },
  ];

  it("produces a file that passes the official GPX 1.1 schema", async () => {
    expect(await schemaErrors(pointsToGpx(points, "Test route"))).toEqual([]);
  });

  it("stays valid and escapes a route name with XML characters", async () => {
    const name = `Tom & Jerry's <"Hill"> Run`;
    const xml = pointsToGpx(points, name);
    expect(await schemaErrors(xml)).toEqual([]);
    const doc = new XmlDomParser().parseFromString(xml, "text/xml");
    expect(doc.getElementsByTagName("name")[1].textContent).toBe(name);
  });

  it("drops points with bad coordinates instead of writing invalid XML", async () => {
    const xml = pointsToGpx(
      [...points, { lat: NaN, lng: 0 }, { lat: 91, lng: 0 }, { lat: 0, lng: 200 }],
      "x"
    );
    expect(await schemaErrors(xml)).toEqual([]);
    expect(xml.match(/<trkpt /g)).toHaveLength(3);
  });

  it("writes one track that a watch app reads as a course", () => {
    const doc = new XmlDomParser().parseFromString(pointsToGpx(points, "x"), "text/xml");
    expect(doc.getElementsByTagName("trk")).toHaveLength(1);
    expect(doc.getElementsByTagName("trkpt")).toHaveLength(3);
    expect(doc.getElementsByTagName("ele")).toHaveLength(2);
  });
});

describe("round trip with an uploaded file", () => {
  const original = stravaStyleGpx();
  let uploaded: ReturnType<typeof processGPXUpload>;
  beforeAll(() => {
    uploaded = processGPXUpload(original, "Sunday Long Run.gpx");
  });

  it("the test fixture itself is valid GPX 1.1", async () => {
    expect(await schemaErrors(original)).toEqual([]);
  });

  it("downloads the original file byte for byte when it is in memory", async () => {
    const r = await resolveGpxForDownload({ gpxText: original });
    expect(r.simplified).toBe(false);
    expect(r.text).toBe(original);
  });

  it("downloads the original from storage when the page only has the cached analysis", async () => {
    const loadFromStorage = vi.fn().mockResolvedValue(original);
    const r = await resolveGpxForDownload({
      gpxText: null,
      content: undefined,
      loadFromStorage,
      displayPoints: uploaded.displayPoints,
    });
    expect(loadFromStorage).toHaveBeenCalledOnce();
    expect(r).toEqual({ text: original, simplified: false });
  });

  it("uses Firestore content before reaching for storage", async () => {
    const loadFromStorage = vi.fn();
    const r = await resolveGpxForDownload({ content: original, loadFromStorage });
    expect(r.text).toBe(original);
    expect(loadFromStorage).not.toHaveBeenCalled();
  });

  it("falls back to a simplified copy that re-analyses to the same route", async () => {
    const r = await resolveGpxForDownload({
      gpxText: null,
      loadFromStorage: () => Promise.reject(new Error("403")),
      displayPoints: uploaded.displayPoints,
      name: uploaded.metadata.routeName,
    });
    expect(r.simplified).toBe(true);
    expect(await schemaErrors(r.text)).toEqual([]);

    // Upload the downloaded file again: the route must still look the same.
    const again = processGPXUpload(r.text, "download.gpx");
    expect(again.metadata.routeName).toBe("Sunday Long Run");
    expect(again.metadata.totalDistance).toBeCloseTo(uploaded.metadata.totalDistance, 0);
    expect(Math.abs(again.metadata.elevationGain - uploaded.metadata.elevationGain)).toBeLessThanOrEqual(5);
    expect(again.metadata.maxElevation).toBeCloseTo(uploaded.metadata.maxElevation ?? 0, 0);
    const [s1, e1] = firstLast(uploaded.displayPoints);
    const [s2, e2] = firstLast(again.displayPoints);
    expect(s2.lat).toBeCloseTo(s1.lat, 5);
    expect(e2.lat).toBeCloseTo(e1.lat, 5);
  });

  it("throws when there is nothing to download", async () => {
    await expect(resolveGpxForDownload({ gpxText: "", displayPoints: [] })).rejects.toThrow(
      /No GPX data/
    );
  });

  it("does not accept a non-GPX response (e.g. an HTML error page) from storage", async () => {
    const r = await resolveGpxForDownload({
      loadFromStorage: async () => "<html><body>Access denied</body></html>",
      displayPoints: uploaded.displayPoints,
    });
    expect(r.simplified).toBe(true);
  });
});

describe("isUsableGpx", () => {
  it("needs a gpx root and at least one point", () => {
    expect(isUsableGpx(stravaStyleGpx())).toBe(true);
    expect(isUsableGpx(`<gpx version="1.1"></gpx>`)).toBe(false);
    expect(isUsableGpx(null)).toBe(false);
  });
});

describe("gpxFilename", () => {
  it.each([
    ["Boston Marathon 2026", "Boston-Marathon-2026.gpx"],
    ["Boston Marathon 2026.gpx", "Boston-Marathon-2026.gpx"],
    ["  my/../route?.GPX ", "my-..-route.gpx"],
    ["Zürich Lauf", "Zürich-Lauf.gpx"],
    ["", "trainpace-route.gpx"],
    [null, "trainpace-route.gpx"],
    ["***", "trainpace-route.gpx"],
  ])("%j → %s", (input, expected) => {
    expect(gpxFilename(input)).toBe(expected);
  });
});
