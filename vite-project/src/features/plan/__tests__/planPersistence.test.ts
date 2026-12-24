import { describe, it, expect, beforeEach } from "vitest";
import { loadDraftInputs } from "../utils/planPersistence";

const store = new Map<string, string>();
globalThis.localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
} as Storage;

const draft = (paceResults: unknown) => ({
  raceDate: "2099-05-01",
  availableDays: [1, 3, 5],
  paceResults,
});

describe("loadDraftInputs", () => {
  beforeEach(() => store.clear());
  const put = (v: unknown) => {
    store.set("trainpace_plan_inputs", JSON.stringify(v));
  };

  it("drops impossible saved paces but keeps the rest of the draft", () => {
    put(draft({ easy: "0:28–0:31", tempo: "0:25", interval: "0:22", race: "0:24" }));
    const d = loadDraftInputs();
    expect(d?.raceDate).toBe("2099-05-01");
    expect(d?.paceResults).toBeUndefined();
  });

  it("keeps plausible saved paces", () => {
    put(draft({ easy: "6:00–6:30", tempo: "5:00", interval: "4:30", race: "4:50" }));
    expect(loadDraftInputs()?.paceResults?.easy).toBe("6:00–6:30");
  });
});
