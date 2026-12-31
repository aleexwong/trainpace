import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { buildFuelShareUrl, parseFuelParams } from "./shareLink";

beforeAll(() => vi.stubGlobal("window", { location: { origin: "https://trainpace.com" } }));
afterAll(() => vi.unstubAllGlobals());

const parse = (query: string) => parseFuelParams(new URLSearchParams(query));

describe("fuel share link", () => {
  it.each([
    [{ raceType: "Full", finishTimeMin: 225, carbsPerHour: 80 }, "3", "45"],
    // The 10K form has no hours field, so a slow 10K stays in minutes.
    [{ raceType: "10K", finishTimeMin: 105, carbsPerHour: 30 }, "0", "105"],
  ] as const)("reopens %o", (plan, timeHours, timeMinutes) => {
    const url = new URL(buildFuelShareUrl(plan));
    expect(parseFuelParams(url.searchParams)).toEqual({
      raceType: plan.raceType,
      timeHours,
      timeMinutes,
      carbsPerHour: plan.carbsPerHour,
    });
  });

  it("reads a Race Simulator link without opening a plan", () => {
    expect(parse("raceType=Full&hours=3&minutes=59")?.carbsPerHour).toBeUndefined();
  });

  it.each(["0", "29", "101", "999", "abc", "6e1", "-50"])("ignores carbs=%s", (carbs) => {
    expect(parse(`raceType=Full&hours=3&minutes=59&carbs=${carbs}`)?.carbsPerHour).toBeUndefined();
  });

  it.each(["raceType=toString&hours=1&minutes=1", "raceType=Full&hours=x&minutes=1", ""])(
    "rejects %s",
    (query) => expect(parse(query)).toBeUndefined()
  );
});
