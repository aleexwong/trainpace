// @vitest-environment jsdom
import { StrictMode, act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Toaster } from "@/components/ui/toaster";
import Register from "@/components/login/Register";
import Login from "@/pages/Login";
import { useFuelPlanPersistence } from "@/features/fuel/hooks/useFuelPlanPersistence";
import { usePacePlanPersistence } from "@/features/pace-calculator/hooks/usePacePlanPersistence";
import { usePendingSave } from "../usePendingSave";

const mocks = vi.hoisted(() => ({
  user: null as { uid: string } | null,
  setDoc: vi.fn(),
  nextId: 0,
}));

vi.mock("@/features/auth/AuthContext", () => ({
  useAuth: () => ({ user: mocks.user, loading: false }),
}));
vi.mock("@/lib/firebase", () => ({ db: {}, auth: {} }));
vi.mock("react-ga4", () => ({ default: { event: vi.fn() } }));
vi.mock("firebase/auth", () => ({
  GoogleAuthProvider: class {},
  createUserWithEmailAndPassword: vi.fn(),
  updateProfile: vi.fn(),
  signInWithPopup: async () => { mocks.user = { uid: "runner-a" }; },
  signInWithEmailAndPassword: async () => {
    mocks.user = { uid: "runner-a" };
    return { user: mocks.user };
  },
}));
vi.mock("firebase/firestore", () => ({
  collection: (_db: unknown, name: string) => name,
  // doc(collection) mints an id; doc(db, name, id) names one.
  doc: (first: unknown, name?: string, id?: string) =>
    id ? { path: `${name}/${id}` } : { id: `${first}-id-${++mocks.nextId}` },
  addDoc: vi.fn(),
  setDoc: mocks.setDoc,
  serverTimestamp: () => "now",
}));

const PACE = {
  inputs: { distance: "10", units: "km", hours: "", minutes: "45", seconds: "30", paceType: "km" },
  results: {
    race: "4:33", easy: "5:40", tempo: "4:45", interval: "4:20",
    maximum: "4:05", speed: "3:50", xlong: "6:00", yasso: "3:30",
  },
  planName: "Spring 10K",
} as unknown as Parameters<ReturnType<typeof usePacePlanPersistence>["saveToDashboard"]>[0];

const FUEL = {
  raceType: "Full", weight: "70", timeHours: "3", timeMinutes: "30", finishTimeMin: 210,
  result: { carbsPerHour: 60, totalCarbs: 210, totalCalories: 840, gelsNeeded: 9, fuelStops: [] },
  userContext: "", selectedPresets: [], recommendations: [],
} as Parameters<ReturnType<typeof useFuelPlanPersistence>["saveToDashboard"]>[0];

function PacePage() {
  usePendingSave("pace");
  const { saveToDashboard } = usePacePlanPersistence();
  return <button onClick={() => saveToDashboard(PACE)}>Save</button>;
}

function FuelPage() {
  usePendingSave("fuel");
  const { saveToDashboard } = useFuelPlanPersistence();
  return <button onClick={() => saveToDashboard(FUEL)}>Save</button>;
}

let where = "";
function Where() {
  const { pathname, search } = useLocation();
  where = pathname + search;
  return null;
}

let container: HTMLDivElement;
let root: Root;

async function render(start: string) {
  await act(async () => {
    root.render(
      <StrictMode>
        <MemoryRouter initialEntries={[start]}>
          <Where />
          <Routes>
            <Route path="/calculator" element={<PacePage />} />
            <Route path="/fuel" element={<FuelPage />} />
            <Route path="/register" element={<Register />} />
            <Route path="/login" element={<Login />} />
            <Route path="/dashboard" element={<p>Dashboard</p>} />
          </Routes>
          <Toaster />
        </MemoryRouter>
      </StrictMode>,
    );
  });
}

async function click(name: string) {
  const node = Array.from(document.querySelectorAll<HTMLElement>("button, a"))
    .find((n) => n.textContent?.trim() === name);
  if (!node) throw new Error(`Missing: ${name}`);
  await act(async () => { node.click(); });
}

async function type(testId: string, value: string) {
  const input = container.querySelector<HTMLInputElement>(`[data-testid="${testId}"]`)!;
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  await act(async () => {
    set.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

function deferred() {
  let resolve!: () => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<void>((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}

const stored = (kind: "pace" | "fuel") =>
  JSON.parse(sessionStorage.getItem(`pending_${kind}_plan`) ?? "null");

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  sessionStorage.clear();
  mocks.user = null;
  mocks.setDoc.mockReset().mockResolvedValue(undefined);
  vi.spyOn(console, "error").mockImplementation(() => {});
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.restoreAllMocks();
});

describe.each([
  {
    kind: "pace" as const,
    path: "/calculator",
    collection: "user_pace_plans",
    fields: { distance: 10, totalSeconds: 2730, planName: "Spring 10K", notes: null },
  },
  {
    kind: "fuel" as const,
    path: "/fuel",
    collection: "user_fuel_plans",
    fields: { raceType: "Full", weight: 70, finishTime: 210, totalCarbs: 210 },
  },
])("guest $kind plan save", ({ kind, path, collection, fields }) => {
  it("is saved once after Google sign-up, then opens the dashboard", async () => {
    await render(path);
    await click("Save");
    expect(where).toMatch(/^\/register\?returnTo=/);
    const { id } = stored(kind);

    await click("Continue with Google");
    expect(mocks.setDoc).toHaveBeenCalledTimes(1);
    expect(mocks.setDoc.mock.calls[0][0]).toEqual({ path: `${collection}/${id}` });
    expect(mocks.setDoc.mock.calls[0][1]).toMatchObject({
      ...fields, userId: "runner-a", createdAt: "now",
    });
    expect(where).toBe("/dashboard");
    expect(stored(kind)).toBeNull();
  });

  it("is saved when an existing runner logs in with email instead", async () => {
    await render(path);
    await click("Save");
    await click("Sign in");
    expect(where).toMatch(/^\/login\?returnTo=/);
    await type("login-email", "runner@example.test");
    await type("login-password", "long-enough-password");
    await act(async () => {
      container.querySelector("form")!
        .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    expect(mocks.setDoc).toHaveBeenCalledTimes(1);
    expect(where).toBe("/dashboard");
  });

  it("keeps the plan when the save fails, and retries onto the same document", async () => {
    mocks.setDoc.mockRejectedValueOnce(new Error("offline"));
    await render(path);
    await click("Save");
    const pending = stored(kind);
    await click("Continue with Google");
    expect(where).toBe(`${path}?savePlan=true`);
    expect(stored(kind)).toEqual(pending);

    await click("Try again");
    expect(mocks.setDoc).toHaveBeenCalledTimes(2);
    expect(mocks.setDoc.mock.calls[1][0]).toEqual(mocks.setDoc.mock.calls[0][0]);
    expect(where).toBe("/dashboard");
    expect(stored(kind)).toBeNull();
  });
});

describe("pending save edge cases", () => {
  const seed = (id: string) =>
    sessionStorage.setItem("pending_pace_plan", JSON.stringify({ id, data: { distance: 5 } }));

  it("does not clear a newer plan or move the runner when an old save lands late", async () => {
    const slow = deferred();
    mocks.setDoc.mockReturnValueOnce(slow.promise);
    mocks.user = { uid: "runner-a" };
    seed("old");
    await render("/calculator?savePlan=true");
    await act(async () => root.render(<p>Another page</p>));

    seed("new");
    where = "elsewhere";
    await act(async () => slow.resolve());
    expect(stored("pace").id).toBe("new");
    expect(where).toBe("elsewhere");
  });

  it("ignores a waiting plan until the runner comes back from the save flow", async () => {
    mocks.user = { uid: "runner-a" };
    seed("waiting");
    await render("/calculator");
    expect(mocks.setDoc).not.toHaveBeenCalled();
    expect(stored("pace").id).toBe("waiting");
  });

  it("stays put and says so when the browser blocks storage", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    await render("/calculator");
    await click("Save");
    expect(where).toBe("/calculator");
    expect(document.body.textContent).toContain("Sign in before saving");
  });
});
