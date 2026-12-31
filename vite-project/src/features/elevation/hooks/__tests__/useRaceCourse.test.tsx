// @vitest-environment jsdom
import { StrictMode, act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import marathonData from "@/data/marathon-data.json";
import { useRaceCourse } from "../useRaceCourse";

const mocks = vi.hoisted(() => ({ docs: {} as Record<string, unknown> }));

vi.mock("@/lib/firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({
  doc: (_db: unknown, name: string, id: string) => `${name}/${id}`,
  // A doc is its data, a promise of it, or missing.
  getDoc: async (path: string) => {
    const data = await mocks.docs[path];
    return { exists: () => data !== undefined, data: () => data };
  },
}));

const { boston, chicago } = marathonData;

let result: ReturnType<typeof useRaceCourse>;
// Every render, because act() hides the ones before effects run.
let renders: Array<{ raceKey?: string; name?: string; start?: number }>;
function Probe({ raceKey }: { raceKey?: string }) {
  result = useRaceCourse(raceKey);
  renders.push({ raceKey, name: result.course?.name, start: result.course?.startElevation });
  return null;
}

let container: HTMLDivElement;
let root: Root;

async function render(raceKey?: string) {
  await act(async () => {
    root.render(
      <StrictMode>
        <Probe raceKey={raceKey} />
      </StrictMode>,
    );
  });
}

function deferred() {
  let resolve!: (value: unknown) => void;
  const promise = new Promise<unknown>((done) => { resolve = done; });
  return { promise, resolve };
}

const point = (ele: number) => ({ lat: 1, lng: 2, ele });

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  mocks.docs = {};
  renders = [];
  vi.spyOn(console, "error").mockImplementation(() => {});
  container = document.createElement("div");
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  vi.restoreAllMocks();
});

describe("useRaceCourse", () => {
  it("returns the bundled course while the route doc is loading", async () => {
    const slow = deferred();
    mocks.docs[`gpx_uploads/${chicago.slug}`] = slow.promise;
    await render("chicago");
    expect(result.course).toEqual(chicago);
    expect(result.pointsPending).toBe(true);
    await act(async () => slow.resolve(undefined));
  });

  it("settles on the bundled course when the doc is missing", async () => {
    await render("chicago");
    expect(result.course).toEqual(chicago);
    expect(result.elevationFromGpx).toBe(false);
    expect(result.resolvedDocId).toBe(chicago.slug);
    expect(result.pointsPending).toBe(false);
    expect(result.error).toBeUndefined();
  });

  it("applies the admin override for the doc and the date", async () => {
    mocks.docs["race_routes/chicago"] = { docId: "newDoc", raceDate: "2027-10-10" };
    mocks.docs["gpx_uploads/newDoc"] = { metadata: { totalDistance: 42.3, elevationGain: 9 } };
    await render("chicago");
    expect(result.resolvedDocId).toBe("newDoc");
    expect(result.raceDate).toBe("2027-10-10");
    expect(result.course).toMatchObject({ elevationGain: 9, raceDate: "2027-10-10" });
  });

  it("prefers static route data over metadata and points", async () => {
    const points = [point(1), point(2)];
    mocks.docs[`gpx_uploads/${chicago.slug}`] = {
      staticRouteData: {
        totalDistance: 42.4,
        totalElevationGain: 111,
        totalElevationLoss: 112,
        elevationProfile: [
          { distanceKm: 0, elevation: 180.6 },
          { distanceKm: 42.4, elevation: 170.2 },
        ],
      },
      metadata: { totalDistance: 1, elevationGain: 2, elevationLoss: 3, startElevation: 4, endElevation: 5 },
      thumbnailPoints: points,
    };
    await render("chicago");
    expect(result.course).toMatchObject({
      distance: chicago.distance, // official, not the track length
      elevationGain: 111,
      elevationLoss: 112,
      startElevation: 181,
      endElevation: 170,
      thumbnailPoints: points,
    });
    expect(result.elevationFromGpx).toBe(true);
  });

  it("fills a metadata-only doc from metadata, then points, then the bundle", async () => {
    mocks.docs[`gpx_uploads/${chicago.slug}`] = {
      metadata: { elevationGain: 120, startElevation: 190 },
      displayPoints: [point(7), point(33)],
    };
    await render("chicago");
    expect(result.course).toMatchObject({
      distance: chicago.distance,
      elevationGain: 120,
      elevationLoss: chicago.elevationLoss,
      startElevation: 190,
      endElevation: 33,
    });
  });

  it("keeps the measured gain and loss for the measured course doc", async () => {
    mocks.docs[`gpx_uploads/${boston.slug}`] = {
      staticRouteData: { totalElevationGain: 999, totalElevationLoss: 999 },
    };
    await render("boston");
    expect(result.course).toMatchObject({
      elevationGain: boston.elevationGain,
      elevationLoss: boston.elevationLoss,
    });
  });

  it("drops the old course on a key change and ignores its late result", async () => {
    const slow = deferred();
    mocks.docs[`gpx_uploads/${boston.slug}`] = slow.promise;
    await render("boston");
    await render("chicago");
    await act(async () => slow.resolve({ metadata: { startElevation: 1 } }));
    expect(result.course).toEqual(chicago);
    expect(result.resolvedDocId).toBe(chicago.slug);
    expect(result.pointsPending).toBe(false);
  });

  it("never renders one race's data under another race", async () => {
    mocks.docs[`gpx_uploads/${boston.slug}`] = { metadata: { startElevation: 1 } };
    await render("boston");
    expect(result.course?.startElevation).toBe(1);
    await render("chicago");
    const chicagoRenders = renders.filter((r) => r.raceKey === "chicago");
    expect(chicagoRenders.length).toBeGreaterThan(0);
    for (const r of chicagoRenders) {
      expect(r).toMatchObject({ name: chicago.name, start: chicago.startElevation });
    }
  });

  it("starts again from the bundled course after a page without one", async () => {
    mocks.docs[`gpx_uploads/${chicago.slug}`] = { metadata: { startElevation: 1 } };
    await render("chicago");
    await render(undefined);
    renders = [];
    await render("chicago");
    expect(renders[0].start).toBe(chicago.startElevation);
  });

  it("applies the date override when the route doc is missing", async () => {
    mocks.docs["race_routes/chicago"] = { raceDate: "2027-10-10" };
    await render("chicago");
    expect(result.course).toEqual({ ...chicago, raceDate: "2027-10-10" });
  });

  it("measures a swapped-in doc's own profile for a measured course", async () => {
    mocks.docs["race_routes/boston"] = { docId: "newDoc" };
    mocks.docs["gpx_uploads/newDoc"] = {
      staticRouteData: {
        elevationProfile: [
          { distanceKm: 0, elevation: 0 },
          { distanceKm: 20, elevation: 50 },
          { distanceKm: 42, elevation: 20 },
        ],
      },
    };
    await render("boston");
    expect(result.course).toMatchObject({ elevationGain: 50, elevationLoss: 30 });
  });

  it("reports a failed read and settles", async () => {
    const failed = Promise.reject(new Error("denied"));
    failed.catch(() => {});
    mocks.docs[`gpx_uploads/${chicago.slug}`] = failed;
    await render("chicago");
    expect(result.error).toBe("denied");
    expect(result.course).toEqual(chicago);
    expect(result.pointsPending).toBe(false);
  });

  it("does nothing without a known race key", async () => {
    for (const key of ["nowhere", "constructor", undefined]) {
      await render(key);
      expect(result.course).toBeUndefined();
      expect(result.pointsPending).toBe(false);
    }
  });
});
