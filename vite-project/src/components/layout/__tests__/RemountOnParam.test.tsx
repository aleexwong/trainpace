// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, it, vi } from "vitest";
import marathonData from "@/data/marathon-data.json";
import PreviewRoute from "@/pages/PreviewRoute";
import { RemountOnParam } from "../RemountOnParam";

const [first, second] = Object.keys(marathonData);

// The first race has a saved route document; the second has none.
vi.mock("@/lib/firebase", () => ({ db: {} }));
vi.mock("@/config/routes", () => ({
  resolveRaceOverride: async (key: string) => ({ docId: key }),
}));
vi.mock("firebase/firestore", () => ({
  doc: (_db: unknown, _collection: string, id: string) => id,
  getDoc: async (id: string) => ({
    exists: () => id === first,
    data: () => ({ staticRouteData: { elevationProfile: [{ distanceKm: 0, elevation: 777 }, { distanceKm: 42, elevation: 2 }] } }),
  }),
}));
vi.mock("@/components/utils/StaticRouteMap", () => ({ default: () => null }));
vi.mock("@/components/SavePreviewRouteButton", () => ({ SavePreviewRouteButton: () => null }));

it("does not show the previous race's stats after moving to another race", async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  await act(async () =>
    root.render(
      <HelmetProvider>
        <MemoryRouter initialEntries={[`/preview-route/${first}`]}>
          <Link id="next" to={`/preview-route/${second}`}>Next</Link>
          <Routes>
            <Route
              path="/preview-route/:slug"
              element={<RemountOnParam name="slug"><PreviewRoute /></RemountOnParam>}
            />
          </Routes>
        </MemoryRouter>
      </HelmetProvider>
    )
  );
  expect(container.textContent).toContain("777 m");

  await act(async () => container.querySelector<HTMLElement>("#next")!.click());
  expect(container.textContent).toContain((marathonData as Record<string, { name: string }>)[second].name);
  expect(container.textContent).not.toContain("777 m");

  await act(async () => root.unmount());
});
