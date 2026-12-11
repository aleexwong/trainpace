import { describe, expect, it } from "vitest";
import { DOMParser } from "@xmldom/xmldom";
import { buildGpxFromPoints, gpxFilename, looksLikeGpx } from "../gpxExport";

describe("gpxFilename", () => {
  it("slugifies the route name and keeps one .gpx extension", () => {
    expect(gpxFilename("Boston Marathon 2026.gpx")).toBe(
      "boston-marathon-2026.gpx"
    );
    expect(gpxFilename("Côte d'Azur / Loop")).toBe("cote-d-azur-loop.gpx");
  });

  it("falls back when the name is empty", () => {
    expect(gpxFilename("")).toBe("trainpace-route.gpx");
    expect(gpxFilename(null)).toBe("trainpace-route.gpx");
    expect(gpxFilename("***")).toBe("trainpace-route.gpx");
  });
});

describe("looksLikeGpx", () => {
  it("accepts GPX and rejects other text", () => {
    expect(looksLikeGpx('<?xml version="1.0"?><gpx version="1.1"></gpx>')).toBe(
      true
    );
    expect(looksLikeGpx("<!DOCTYPE html><html><body>404</body></html>")).toBe(
      false
    );
    expect(looksLikeGpx(null)).toBe(false);
  });
});

describe("buildGpxFromPoints", () => {
  it("writes a parseable track with escaped name and optional elevation", () => {
    const xml = buildGpxFromPoints("Hills & <Dales>", [
      { lat: 42.1, lng: -71.5, ele: 120.44 },
      { lat: 42.2, lng: -71.4 },
      { lat: Number.NaN, lng: -71.3, ele: 5 },
    ]);

    expect(looksLikeGpx(xml)).toBe(true);
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    const pts = doc.getElementsByTagName("trkpt");
    expect(pts.length).toBe(2);
    expect(pts[0].getAttribute("lat")).toBe("42.100000");
    expect(pts[0].getAttribute("lon")).toBe("-71.500000");
    expect(pts[0].getElementsByTagName("ele")[0].textContent).toBe("120.4");
    expect(pts[1].getElementsByTagName("ele").length).toBe(0);
    expect(doc.getElementsByTagName("name")[0].textContent).toBe(
      "Hills & <Dales>"
    );
  });
});
