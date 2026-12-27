/**
 * Build src/data/race-index.json, the small file behind the /race page:
 *  - races: month, place, distance and terrain per race page, from
 *    race-guides/*.json and marathon-data.json (raceIndex.test.ts fails when
 *    this drifts from them)
 *  - tracks: course outlines for the featured cards, from each course's
 *    uploaded GPX (Firestore `gpx_uploads`), simplified to 250 points
 *
 * Bundled so /race loads neither 91 guide files nor the full GPX documents.
 *
 *   npx vite-node scripts/buildRaceIndex.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { getCurrentDocumentId } from "../src/config/routes";
import marathonData from "../src/data/marathon-data.json";
import { buildRaceFacts } from "../src/features/seo-pages/raceFacts";
import { FEATURED_RACES } from "../src/features/seo-pages/raceIndex";
import { raceSeoPageMap } from "../src/features/seo-pages/seoPages";
import { simplifyRoute } from "../src/lib/mapbox/polyline";

const MAX_POINTS = 250;

const env = Object.fromEntries(
  readFileSync(new URL("../.env", import.meta.url), "utf8")
    .split("\n")
    .map((l) => l.match(/^\s*([A-Z_]+)\s*=\s*"?([^"]*)"?\s*$/))
    .filter((m): m is RegExpMatchArray => !!m)
    .map((m) => [m[1], m[2]])
);
const BASE = `https://firestore.googleapis.com/v1/projects/${env.VITE_FIREBASE_PROJECT_ID}/databases/(default)/documents`;

async function stringField(path: string, field: string): Promise<string | undefined> {
  const res = await fetch(`${BASE}/${path}?key=${env.VITE_FIREBASE_API_KEY}`);
  if (res.status === 404) return undefined;
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  const json = (await res.json()) as { fields?: Record<string, { stringValue?: string }> };
  return json.fields?.[field]?.stringValue;
}

const tracks: Record<string, number[][]> = {};
for (const slug of FEATURED_RACES) {
  const key = raceSeoPageMap.get(slug)!.previewRouteKey as keyof typeof marathonData;
  const docId =
    (await stringField(`race_routes/${key}`, "docId")) ||
    getCurrentDocumentId(marathonData[key].slug);
  const gpx = (await stringField(`gpx_uploads/${docId}`, "content")) ?? "";
  const points = [...gpx.matchAll(/<(?:trkpt|rtept)\b([^>]*)>/g)].map((m) => ({
    lat: Number(m[1].match(/\blat=["']([^"']+)/)?.[1]),
    lng: Number(m[1].match(/\blon=["']([^"']+)/)?.[1]),
  }));
  if (points.length < 50) throw new Error(`${slug}: only ${points.length} GPX points`);
  const outline = simplifyRoute(points, MAX_POINTS);
  tracks[slug] = outline.map((p) => [Number(p.lat.toFixed(5)), Number(p.lng.toFixed(5))]);
  console.log(`${slug}: ${points.length} GPX points, ${outline.length} kept`);
}

// One race per line keeps diffs readable.
const lines = (o: object) =>
  Object.entries(o)
    .map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`)
    .join(",\n");
writeFileSync(
  new URL("../src/data/race-index.json", import.meta.url),
  `{\n  "races": {\n${lines(buildRaceFacts())}\n  },\n  "tracks": {\n${lines(tracks)}\n  }\n}\n`
);
