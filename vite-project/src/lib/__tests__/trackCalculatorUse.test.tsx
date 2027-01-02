// @vitest-environment jsdom
import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SUGGESTED_TIMES } from "@/features/pace-calculator/types";
import { usePlanGenerator } from "@/features/plan/hooks/usePlanGenerator";
import { calculatorSeoPageMap } from "@/features/seo-pages/seoPages";
import CalculatorSeoLanding from "@/pages/CalculatorSeoLanding";
import ElevationPage from "@/pages/ElevationPageV2";
import FuelPlannerPage from "@/pages/FuelPlannerPage";
import RaceSimPage from "@/pages/RaceSimPage";
import TrainingPaceCalculator from "@/pages/TrainingPaceCalculator";
import VdotCalculatorPage from "@/pages/VdotCalculatorPage";
import { calculatorPage } from "../trackCalculatorUse";

const mocks = vi.hoisted(() => ({ capture: vi.fn(), gaEvent: vi.fn() }));

vi.mock("posthog-js", () => ({ default: { capture: mocks.capture } }));
vi.mock("react-ga4", () => ({ default: { event: mocks.gaEvent } }));
vi.mock("@/lib/firebase", () => ({ db: {}, storage: {}, auth: {} }));
vi.mock("@/features/auth/AuthContext", () => ({
  useAuth: () => ({ user: null, loading: false }),
}));
vi.mock("@/features/poster", () => ({ PosterButton: () => null }));
// The real page and upload hook, with a stub file picker and API reply.
vi.mock("@/features/elevation", async () => {
  const { useFileUpload } = await vi.importActual<
    typeof import("@/features/elevation/hooks/useFileUpload")
  >("@/features/elevation/hooks/useFileUpload");
  const noop = () => {};
  const performAnalysis = async () => ({
    totalDistanceKm: 10,
    elevationGain: 50,
    profile: [{ distanceKm: 0, elevation: 1 }, { distanceKm: 10, elevation: 9 }],
  });
  return {
    DEFAULT_ANALYSIS_SETTINGS: { basePaceMinPerKm: 5, gradeThreshold: 2 },
    useFileUpload,
    useGpxAnalysis: () => ({ performAnalysis }),
    useRouteLoader: () => ({
      setRouteMetadata: noop,
      setAnalysisData: noop,
      setOriginalGpxText: noop,
    }),
    GpxUploader: ({ onFileParsed }: { onFileParsed: (...args: unknown[]) => void }) => (
      <button
        onClick={() =>
          onFileParsed(
            "<gpx/>",
            "My morning run.gpx",
            "https://example.com/run.gpx",
            "doc1",
            [{ lat: 49, lng: -123 }],
            "/elevationfinder/my-morning-run-a1b2c3"
          )
        }
      >
        Upload test route
      </button>
    ),
    RouteDashboard: () => null,
    DownloadGpxButton: () => null,
  };
});

let container: HTMLDivElement;
let root: Root;

async function open(url: string, element: ReactElement, routePath = "*") {
  window.history.replaceState(null, "", url);
  await act(async () => {
    root.render(
      <HelmetProvider>
        <BrowserRouter>
          <Routes>
            <Route path={routePath} element={element} />
          </Routes>
        </BrowserRouter>
      </HelmetProvider>
    );
  });
}

function byText(text: string) {
  const match = [...container.querySelectorAll("button")].find((b) => b.textContent?.trim() === text);
  if (!match) throw new Error(`Missing button: ${text}`);
  return match;
}

function byTestId(id: string) {
  const match = container.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  if (!match) throw new Error(`Missing element: ${id}`);
  return match;
}

const click = (element: HTMLElement) => act(async () => element.click());

/** Sets a controlled input the way typing does. */
const type = (label: string, value: string) =>
  act(async () => {
    const input = container.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

/** The whole event: any extra property, such as a race time, fails the test. */
function expectOneUse(calculator: string, page: string) {
  expect(mocks.capture.mock.calls).toEqual([
    [
      "calculator_used",
      { calculator, page, $pathname: page, $current_url: window.location.origin + page },
    ],
  ]);
}

beforeEach(() => {
  Object.assign(globalThis, {
    IS_REACT_ACT_ENVIRONMENT: true,
    // jsdom has no layout, so it implements neither of these.
    ResizeObserver: class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  });
  Element.prototype.scrollIntoView = vi.fn();
  localStorage.clear();
  mocks.capture.mockReset();
  mocks.gaEvent.mockReset();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

describe("calculatorPage", () => {
  it.each([
    ["/calculator/sub-4-marathon", "/calculator/sub-4-marathon"],
    ["/vdot", "/vdot"],
    ["/elevationfinder", "/elevation-finder"],
    ["/elevationfinder/my-morning-run-a1b2c3", "/elevation-finder"],
    ["/elevation-finder/doc1", "/elevation-finder"],
  ])("reports %s as %s", (path, page) => expect(calculatorPage(path)).toBe(page));
});

describe("calculator_used", () => {
  it("names the search page the pace calculator was used on, and keeps the Google event", async () => {
    const page = [...calculatorSeoPageMap.values()].find((p) => p.initialInputs?.minutes)!;
    await open(page.path, <CalculatorSeoLanding />, "/calculator/:seoSlug");
    expect(mocks.capture).not.toHaveBeenCalled();

    await click(byTestId("pace-calculate"));
    expectOneUse("pace", page.path);
    expect(mocks.gaEvent).toHaveBeenCalledWith(
      expect.objectContaining({ category: "Pace Calculator", action: "Calculated Paces" })
    );
  });

  it("counts a suggested time once, and an empty form not at all", async () => {
    await open("/calculator", <TrainingPaceCalculator />);
    await click(byTestId("pace-calculate"));
    expect(mocks.capture).not.toHaveBeenCalled();

    await click(byTestId("preset-marathon"));
    await click(byText(SUGGESTED_TIMES["Marathon"][0].label));
    expectOneUse("pace", "/calculator");
  });

  it("counts a VDOT calculation", async () => {
    await open("/vdot", <VdotCalculatorPage />);
    await click(byText("5K"));
    await type("Minutes", "25");
    expect(mocks.capture).not.toHaveBeenCalled();
    await click(byText("Calculate VDOT"));
    expectOneUse("vdot", "/vdot");
  });

  it("does not count a VDOT result that a shared link opened", async () => {
    await open("/vdot?d=5000&t=1500", <VdotCalculatorPage />);
    expect(container.textContent).toContain("VDOT Dashboard");
    expect(mocks.capture).not.toHaveBeenCalled();
  });

  it("leaves the race and time in the address out of a fuel plan event", async () => {
    await open("/fuel?raceType=Full&hours=3&minutes=45", <FuelPlannerPage />);
    await click(byTestId("fuel-calculate"));
    expectOneUse("fuel", "/fuel");
  });

  it("counts a race simulation, but not one that a link ran", async () => {
    await open("/simulate?course=boston&goal=3:29:59", <RaceSimPage />);
    expect(mocks.capture).not.toHaveBeenCalled();
    await click(byText("Simulate"));
    expectOneUse("race_simulator", "/simulate");
  });

  it("counts a generated plan, but not a rejected one", async () => {
    function Harness() {
      const { generate } = usePlanGenerator();
      const plan = (raceDate: string) =>
        generate({
          goalRace: "Marathon",
          raceDate,
          currentFitness: "beginner",
          availableDays: ["Tue", "Thu", "Sat", "Sun"],
        });
      return (
        <>
          <button onClick={() => plan("2020-01-01")}>Past race</button>
          <button onClick={() => plan("2099-06-07")}>Future race</button>
        </>
      );
    }
    await open("/plan", <Harness />);
    await click(byText("Past race"));
    expect(mocks.capture).not.toHaveBeenCalled();
    await click(byText("Future race"));
    expectOneUse("plan", "/plan");
  });

  it("leaves the uploaded route's name out of an elevation event", async () => {
    await open("/elevation-finder", <ElevationPage />);
    await click(byText("Upload test route"));
    await vi.waitFor(() => expect(mocks.capture).toHaveBeenCalled());
    // The address bar now names the route, but the event does not.
    expect(window.location.pathname).toContain("my-morning-run");
    expectOneUse("elevation", "/elevation-finder");
  });
});
