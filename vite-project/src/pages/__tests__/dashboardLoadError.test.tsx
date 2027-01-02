// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import DashboardV2 from "../DashboardV2";

const mocks = vi.hoisted(() => ({ failing: new Set<string>(), user: { uid: "runner-a" } }));

vi.mock("@/features/auth/AuthContext", () => ({
  useAuth: () => ({ user: mocks.user, loading: false }),
}));
vi.mock("@/lib/firebase", () => ({ db: {}, auth: {}, storage: {}, app: {} }));
vi.mock("react-ga4", () => ({ default: { event: vi.fn() } }));
vi.mock("firebase/firestore", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  collection: (_db: unknown, name: string) => name,
  doc: () => ({}),
  where: vi.fn(),
  orderBy: vi.fn(),
  query: (name: string) => name,
  getDoc: async () => ({ exists: () => false, data: () => undefined }),
  getDocsFromServer: async (name: string) => {
    if (mocks.failing.has(name)) throw new Error("unavailable");
    return { docs: [], forEach: () => undefined };
  },
}));

let root: Root;
let container: HTMLElement;

beforeEach(() => {
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  mocks.failing.clear();
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const click = (label: RegExp) =>
  act(async () => {
    [...container.querySelectorAll("button")].find((b) => label.test(b.textContent ?? ""))!.click();
  });

it.each([
  [/^Routes/, "gpx_uploads", "Your routes could not be loaded.", "No Routes Yet"],
  [/^Pace Plans/, "user_pace_plans", "Your pace plans could not be loaded.", "No Pace Plans Yet"],
  [/^Fuel Plans/, "user_fuel_plans", "Your fuel plans could not be loaded.", "No Fuel Plans Yet"],
  [/^Training Plans/, "user_training_plans", "Your training plans could not be loaded.", "No training plans yet"],
])("%s tab: a failed load shows an error, then recovers on retry", async (tab, collection, error, empty) => {
  mocks.failing.add(collection);
  await act(async () =>
    root.render(
      <HelmetProvider>
        <MemoryRouter>
          <DashboardV2 />
        </MemoryRouter>
      </HelmetProvider>
    )
  );
  await click(tab);
  expect(container.textContent).toContain(error);
  expect(container.textContent).not.toContain(empty);

  mocks.failing.clear();
  await click(/^Try again$/);
  expect(container.textContent).not.toContain(error);
  expect(container.textContent).toContain(empty);
});
