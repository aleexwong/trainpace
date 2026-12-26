// @vitest-environment jsdom
import { StrictMode, act, type ComponentProps } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FirebaseError } from "firebase/app";
import type { PlanGeneratorInputs } from "../types";
import type { PlanProgress } from "../hooks/usePlanProgress";
import type { PlanEditor } from "../hooks/usePlanEditor";
import { TrainingPlanGenerator } from "../components/TrainingPlanGenerator";

const mocks = vi.hoisted(() => ({
  user: null as { uid: string } | null,
  loading: false,
  setDoc: vi.fn(),
  updateProgress: vi.fn(),
  updateSchedule: vi.fn(),
}));

vi.mock("../../auth/AuthContext", () => ({
  useAuth: () => ({ user: mocks.user, loading: mocks.loading }),
}));
vi.mock("../../../lib/firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({
  doc: (_db: unknown, _collection: string, id: string) => ({ id }),
  setDoc: mocks.setDoc,
  serverTimestamp: () => ({ serverTimestamp: true }),
}));
vi.mock("../actions", () => ({
  updateTrainingPlanProgress: mocks.updateProgress,
  updateTrainingPlanSchedule: mocks.updateSchedule,
}));
vi.mock("../components/PlanInputForm", () => ({
  PlanInputForm: ({ onGenerate }: { onGenerate: (input: PlanGeneratorInputs) => void }) => (
    <>
      <input aria-label="Test field" />
      <button onClick={() => onGenerate(inputs)}>Generate test plan</button>
    </>
  ),
}));
vi.mock("../components/PlanOverview", () => ({ PlanOverview: () => null }));
vi.mock("../components/PlanStats", () => ({ PlanStats: () => null }));
vi.mock("../components/ThisWeekCard", () => ({ ThisWeekCard: () => null }));
vi.mock("../components/WeekCard", () => ({ WeekCard: () => null }));
vi.mock("../components/PlanCalendar", () => ({
  PlanCalendar: ({ progress, editor }: { progress: PlanProgress; editor: PlanEditor }) => (
    <>
      <span data-complete>{progress.isComplete(1, "Tue") ? "done" : "not done"}</span>
      <button onClick={() => progress.toggle(1, "Tue")}>Toggle test workout</button>
      <button onClick={() => editor.moveWorkout({ weekNumber: 1, fromDay: "Tue", toDay: "Wed" })}>
        Move test workout
      </button>
      <button onClick={() => editor.moveWorkout({ weekNumber: 1, fromDay: "Wed", toDay: "Tue" })}>
        Move test workout back
      </button>
    </>
  ),
}));

const inputs: PlanGeneratorInputs = {
  goalRace: "Half Marathon",
  raceDate: "2099-06-07",
  currentFitness: "beginner",
  availableDays: ["Tue", "Thu", "Sat", "Sun"],
};

function deferred() {
  let resolve!: () => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<void>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

let container: HTMLDivElement;
let root: Root;

async function render(props: ComponentProps<typeof TrainingPlanGenerator> = {}) {
  await act(async () => {
    root.render(<StrictMode><TrainingPlanGenerator {...props} /></StrictMode>);
  });
}

function button(name: string) {
  const match = Array.from(container.querySelectorAll("button"))
    .find((node) => node.textContent?.trim() === name);
  if (!match) throw new Error("Missing button: " + name);
  return match;
}

async function click(name: string) {
  await act(async () => { button(name).click(); });
}

function draftId(): string {
  return JSON.parse(localStorage.getItem("trainpace_plan_draft")!).id;
}

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  // jsdom has no layout, so it does not implement scrollIntoView.
  Element.prototype.scrollIntoView = vi.fn();
  localStorage.clear();
  mocks.user = { uid: "runner-a" };
  mocks.loading = false;
  mocks.setDoc.mockReset().mockResolvedValue(undefined);
  mocks.updateProgress.mockReset().mockResolvedValue(undefined);
  mocks.updateSchedule.mockReset().mockResolvedValue(undefined);
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  localStorage.clear();
});

describe("training plan session ownership", () => {
  it("starts B unsaved and writes B's progress and moves only to B after saving A", async () => {
    await render();
    await click("Generate test plan");
    const firstId = draftId();
    await click("Save to Dashboard");
    expect(mocks.setDoc.mock.calls[0][0]).toEqual({ id: firstId });

    await click("Start over");
    await click("Generate test plan");
    const secondId = draftId();
    expect(secondId).not.toBe(firstId);
    expect(button("Save to Dashboard")).toBeTruthy();

    await click("Toggle test workout");
    await click("Move test workout");
    expect(mocks.updateProgress).not.toHaveBeenCalled();
    expect(mocks.updateSchedule).not.toHaveBeenCalled();

    // Back to Tue, still ticked, so the saved plan has a Tue workout to untick.
    await click("Move test workout back");

    await click("Save to Dashboard");
    expect(mocks.setDoc.mock.calls[1][0]).toEqual({ id: secondId });
    expect(mocks.setDoc.mock.calls[1][1].createdAt).toEqual({ serverTimestamp: true });
    expect(mocks.setDoc.mock.calls[1][1].updatedAt).toBeUndefined();
    await click("Toggle test workout");
    expect(mocks.updateProgress).toHaveBeenCalledWith(secondId, "1:Tue", null);
    await click("Move test workout");
    expect(mocks.updateSchedule.mock.calls[0][0]).toBe(secondId);
  });

  it("starts a separate unsaved plan from incoming paces without asking again", async () => {
    await render();
    await click("Generate test plan");
    const firstId = draftId();
    await click("Save to Dashboard");
    await render({ prefillPaces: { easy: "6:30", tempo: "5:15", interval: "4:45", race: "5:00" } });
    await click("Start a new plan with these paces");
    await click("Generate test plan");
    expect(draftId()).not.toBe(firstId);
    expect(button("Save to Dashboard")).toBeTruthy();
    expect(container.textContent).not.toContain("You brought new paces");
    await click("Toggle test workout");
    expect(mocks.updateProgress).not.toHaveBeenCalled();
  });

  it("discards guest completion ticks when starting a different draft", async () => {
    mocks.user = null;
    await render();
    await click("Generate test plan");
    await click("Toggle test workout");
    expect(container.querySelector("[data-complete]")?.textContent).toBe("done");

    await click("Start over");
    await click("Generate test plan");
    expect(container.querySelector("[data-complete]")?.textContent).toBe("not done");
    expect(localStorage.getItem("trainpace_plan_progress")).toBeNull();
  });

  it("does not let an old save clear the new draft's progress or mark it saved", async () => {
    const oldSave = deferred();
    mocks.setDoc.mockReturnValueOnce(oldSave.promise);
    await render();
    await click("Generate test plan");
    await click("Save to Dashboard");
    await click("Start over");
    await click("Generate test plan");
    const secondId = draftId();
    await click("Toggle test workout");
    const secondProgress = localStorage.getItem("trainpace_plan_progress");

    await act(async () => oldSave.resolve());
    expect(draftId()).toBe(secondId);
    expect(localStorage.getItem("trainpace_plan_progress")).toBe(secondProgress);
    expect(button("Save to Dashboard")).toBeTruthy();
    expect(mocks.updateProgress).not.toHaveBeenCalled();
  });

  it("ignores an old permission failure after switching accounts", async () => {
    const oldSave = deferred();
    mocks.setDoc.mockReturnValueOnce(oldSave.promise);
    await render();
    await click("Generate test plan");
    const id = draftId();
    await click("Save to Dashboard");

    mocks.user = { uid: "runner-b" };
    await render();
    await act(async () => oldSave.reject(new FirebaseError("permission-denied", "old account")));
    expect(mocks.setDoc).toHaveBeenCalledTimes(1);
    expect(container.textContent).not.toContain("Failed to save plan");
    expect(button("Save to Dashboard")).toBeTruthy();

    await click("Save to Dashboard");
    expect(mocks.setDoc.mock.calls[1][0]).toEqual({ id });
    expect(mocks.setDoc.mock.calls[1][1].userId).toBe("runner-b");
  });

  it("keeps guest ticks through sign-in and auto-saves once under StrictMode", async () => {
    mocks.user = null;
    await render();
    await click("Generate test plan");
    const id = draftId();
    await click("Toggle test workout");
    localStorage.setItem("trainpace_plan_pending_save", "1");

    mocks.user = { uid: "runner-a" };
    await render();
    expect(mocks.setDoc).toHaveBeenCalledTimes(1);
    expect(mocks.setDoc.mock.calls[0][0]).toEqual({ id });
    expect(mocks.setDoc.mock.calls[0][1].completedWorkouts["1:Tue"]).toEqual(expect.any(String));
    expect(localStorage.getItem("trainpace_plan_draft")).toBeNull();
    expect(localStorage.getItem("trainpace_plan_pending_save")).toBeNull();
    expect(localStorage.getItem("trainpace_plan_progress")).toBeNull();
  });

  it("keeps what the runner typed when auth finishes loading", async () => {
    mocks.user = null;
    mocks.loading = true;
    await render();
    container.querySelector("input")!.value = "typed early";

    mocks.user = { uid: "runner-a" };
    mocks.loading = false;
    await render();
    expect(container.querySelector("input")!.value).toBe("typed early");
  });

  it("ignores a previous session's failed schedule move after starting B", async () => {
    const oldMove = deferred();
    mocks.updateSchedule.mockReturnValueOnce(oldMove.promise);
    await render();
    await click("Generate test plan");
    await click("Save to Dashboard");
    await click("Move test workout");
    await click("Start over");
    await click("Generate test plan");
    const secondId = draftId();

    await act(async () => oldMove.reject(new Error("old schedule write")));
    expect(draftId()).toBe(secondId);
    expect(container.textContent).not.toContain("Couldn't save that change");
    expect(button("Save to Dashboard")).toBeTruthy();
  });
});
