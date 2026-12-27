/**
 * Facts for every race on the /race page. Reads all the guide files, so only
 * scripts/buildRaceIndex.ts and its test use this; the page reads the
 * generated src/data/race-index.json.
 */
import marathonData from "@/data/marathon-data.json";
import { getRaceGuide } from "@/lib/llm/page-docs";
import { MONTHS, type RaceFacts } from "./raceIndex";
import { raceSeoPages } from "./seoPages";

const courses = marathonData as Record<
  string,
  { city: string; country: string; raceDate: string; terrain: string }
>;

export function buildRaceFacts(): Record<string, RaceFacts> {
  const facts: Record<string, RaceFacts> = {};
  for (const page of raceSeoPages) {
    // Pages that point at another race's page would list the race twice.
    if (page.canonicalUrl) continue;
    const course = page.previewRouteKey ? courses[page.previewRouteKey] : undefined;
    const guide = course ? undefined : getRaceGuide(page.slug);
    const source = course ?? guide;
    if (!source) continue; // the 5K, 10K, half and marathon pages aren't events
    const month = course ? course.raceDate.split(" ")[0] : guide!.month;
    if (!MONTHS.includes(month)) throw new Error(`${page.slug}: unknown month "${month}"`);
    facts[page.slug] = {
      name: page.h1.replace(/ Race Prep$/, ""),
      place: `${source.city}, ${source.country}`,
      month,
      distance: guide && guide.distanceKm < 30 ? "half" : "marathon",
      terrain: source.terrain,
    };
  }
  return facts;
}
