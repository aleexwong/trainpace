/**
 * Build src/data/course-elevation.json: one elevation gain/loss per built-in
 * course, measured from the course's full elevation profile (the Firestore
 * `gpx_uploads` doc its race page resolves to) with profileGainLoss — the
 * same 3 m hysteresis the Elevation Finder dashboard uses.
 *
 * Only courses in PUBLISHED are written. The rest are printed for review:
 * several stored profiles are noisy (flat Amsterdam and Tokyo measure
 * 156 m and 444 m), so publishing them would trade one wrong number for
 * another. Add a course once its numbers look sane (gain − loss matches
 * the start/finish heights, flat courses read flat). This is a
 * consistency check, not verification: gain also depends on the profile's
 * point spacing (Boston reads 217 m raw, ~172 m resampled to 100 m).
 *
 * Pages read the manifest through features/elevation/courseElevation.ts;
 * marathon-data.json's elevationGain/elevationLoss (and FAQ prose) for a
 * published course must match it, which a Vitest checks.
 *
 *   npx vite-node scripts/buildCourseElevation.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { profileGainLoss } from "../src/features/elevation/utils";
import { getCurrentDocumentId } from "../src/config/routes";

const env = Object.fromEntries(
  readFileSync(new URL("../.env", import.meta.url), "utf8")
    .split("\n")
    .map((l) => l.match(/^\s*([A-Z_]+)\s*=\s*"?([^"]*)"?\s*$/))
    .filter((m): m is RegExpMatchArray => !!m)
    .map((m) => [m[1], m[2]])
);
const BASE = `https://firestore.googleapis.com/v1/projects/${env.VITE_FIREBASE_PROJECT_ID}/databases/(default)/documents`;

// Firestore REST encodes each field as { stringValue | integerValue | ... }.
type Fs = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  mapValue?: { fields?: Record<string, Fs> };
  arrayValue?: { values?: Fs[] };
};
type Plain = string | number | undefined | Plain[] | { [k: string]: Plain };
const val = (v: Fs | undefined): Plain => {
  if (!v) return undefined;
  if (v.stringValue !== undefined) return v.stringValue;
  if (v.integerValue !== undefined) return Number(v.integerValue);
  if (v.doubleValue !== undefined) return v.doubleValue;
  if (v.mapValue)
    return Object.fromEntries(Object.entries(v.mapValue.fields ?? {}).map(([k, x]) => [k, val(x)]));
  if (v.arrayValue) return (v.arrayValue.values ?? []).map(val);
  return undefined;
};
type RouteDoc = {
  docId?: string;
  staticRouteData?: { elevationProfile?: Array<{ distanceKm: number; elevation: number }> };
};
async function getDoc(path: string): Promise<RouteDoc | null> {
  const res = await fetch(`${BASE}/${path}?key=${env.VITE_FIREBASE_API_KEY}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  const json = (await res.json()) as { fields?: Record<string, Fs> };
  return val({ mapValue: { fields: json.fields } }) as RouteDoc;
}

const PUBLISHED = new Set(["boston"]);

const dataPath = new URL("../src/data/marathon-data.json", import.meta.url);
const races: Record<string, { slug: string }> = JSON.parse(readFileSync(dataPath, "utf8"));
const out: Record<string, unknown> = {};

for (const [key, race] of Object.entries(races)) {
  const override = await getDoc(`race_routes/${key}`).catch(() => null);
  const docId: string = override?.docId || getCurrentDocumentId(race.slug);
  const docData = await getDoc(`gpx_uploads/${docId}`);
  const profile: Array<{ distanceKm: number; elevation: number }> =
    docData?.staticRouteData?.elevationProfile ?? [];
  if (profile.length < 2) {
    console.warn(`${key}: no profile on gpx_uploads/${docId}; left unavailable`);
    continue;
  }
  const { gain, loss } = profileGainLoss(profile);
  const version = createHash("sha256")
    .update(JSON.stringify(profile.map((p) => [p.distanceKm, p.elevation])))
    .digest("hex")
    .slice(0, 12);
  console.log(key, docId, profile.length, Math.round(gain), Math.round(loss), PUBLISHED.has(key) ? "PUBLISHED" : "review only");
  if (!PUBLISHED.has(key)) continue;
  out[key] = {
    docId,
    profileVersion: version,
    points: profile.length,
    gainM: Math.round(gain),
    lossM: Math.round(loss),
  };
}

writeFileSync(
  new URL("../src/data/course-elevation.json", import.meta.url),
  JSON.stringify(
    {
      method:
        "Full elevation profile of the course's Elevation Finder route; rises and drops under 3 m ignored as GPS noise (profileGainLoss); rounded to the metre.",
      courses: out,
    },
    null,
    2
  ) + "\n"
);
