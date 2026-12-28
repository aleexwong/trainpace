import { describe, expect, it } from "vitest";
import data from "@/data/race-index.json";
import { buildRaceFacts } from "../raceFacts";
import { FEATURED_RACES, TERRAINS, filterRaces, groupByMonth, type Race } from "../raceIndex";
import { raceSeoPages } from "../seoPages";

const races: Race[] = Object.entries(data.races).map(([slug, r]) => ({ slug, ...r }));
const none = { q: "", distance: "", month: "", terrain: "" };

describe("race-index.json", () => {
  it("matches the guides and course data (else run scripts/buildRaceIndex.ts)", () => {
    expect(data.races).toEqual(buildRaceFacts());
  });

  it("covers every race page except duplicates and the plain distances", () => {
    const missing = raceSeoPages.map((p) => p.slug).filter((slug) => !(slug in data.races));
    expect(missing).toEqual(["rbc-brooklyn-half", "5k", "10k", "half-marathon", "marathon"]);
  });

  it("uses only terrains the filter offers", () => {
    for (const race of races) expect(TERRAINS).toContain(race.terrain);
  });

  it("has a detailed outline for every featured race", () => {
    expect(Object.keys(data.tracks)).toEqual(FEATURED_RACES);
    for (const track of Object.values(data.tracks)) expect(track.length).toBeGreaterThan(80);
  });
});

describe("filterRaces", () => {
  it("combines filters and ignores accents, case and word order", () => {
    const halves = filterRaces(races, { ...none, distance: "half", terrain: "flat" });
    expect(halves.length).toBeGreaterThan(0);
    expect(halves.every((r) => r.distance === "half" && r.terrain === "flat")).toBe(true);
    expect(filterRaces(races, { ...none, q: "marathon BÓSTON" }).map((r) => r.slug)).toEqual([
      "boston-marathon",
    ]);
  });
});

describe("groupByMonth", () => {
  it("starts at the given month, wraps, and keeps every race", () => {
    const groups = groupByMonth(races, 11);
    expect(groups[0].month).toBe("December");
    expect(groups[1].month).toBe("January");
    expect(groups.flatMap((g) => g.races)).toHaveLength(races.length);
  });
});
