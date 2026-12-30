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
function Probe({ raceKey }: { raceKey?: string }) {
  result = useRaceCourse(raceKey);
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
    expect(result.resolvedDocId).toBe(chicago.slug);
    expect(result.pointsPending).toBe(false);
    expect(result.error).toBeUndefined();
  });

  it("applies the admin override for the doc and the date", async () => {
    mocks.docs["race_routes/chicago"] = { docId: "newDoc", raceDate: "2027-10-10" };
    mocks.docs["gpx_uploads/newDoc"] = { metadata: { totalDistance: 42.3 } };
    await render("chicago");
    expect(result.resolvedDocId).toBe("newDoc");
    expect(result.raceDate).toBe("2027-10-10");
    expect(result.course).toMatchObject({ distance: 42.3, raceDate: "2027-10-10" });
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
      distance: 42.4,
      elevationGain: 111,
      elevationLoss: 112,
      startElevation: 181,
      endElevation: 170,
      thumbnailPoints: points,
    });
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
    await act(async () => slow.resolve({ metadata: { totalDistance: 1 } }));
    expect(result.course).toEqual(chicago);
    expect(result.resolvedDocId).toBe(chicago.slug);
    expect(result.pointsPending).toBe(false);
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
    await render("nowhere");
    expect(result.course).toBeUndefined();
    expect(result.pointsPending).toBe(false);
  });
});
