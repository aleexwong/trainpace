/** Filtering and grouping for the /race page. */

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const TERRAINS = ["flat", "rolling", "hilly", "net downhill"];

export interface RaceFacts {
  name: string;
  place: string;
  month: string;
  distance: string;
  terrain: string;
}

export type Race = RaceFacts & { slug: string };

/** Races shown as course cards, in order. */
export const FEATURED_RACES = [
  "boston-marathon",
  "nyc-marathon",
  "chicago-marathon",
  "berlin-marathon",
  "london-marathon",
  "tokyo-marathon",
  "sydney-marathon",
  "paris-marathon",
];

export interface RaceFilters {
  q: string;
  distance: string;
  month: string;
  terrain: string;
}

/** Lower case without accents, so "reykjavik" finds "Reykjavík". */
const fold = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function filterRaces(races: Race[], filters: RaceFilters): Race[] {
  const words = fold(filters.q).split(/\s+/).filter(Boolean);
  return races.filter((race) => {
    if (filters.distance && race.distance !== filters.distance) return false;
    if (filters.month && race.month !== filters.month) return false;
    if (filters.terrain && race.terrain !== filters.terrain) return false;
    const text = fold(`${race.name} ${race.place} ${race.month}`);
    return words.every((word) => text.includes(word));
  });
}

/** Races by month, starting from `startMonth` (0-11) and wrapping round the year. */
export function groupByMonth(
  races: Race[],
  startMonth: number
): Array<{ month: string; races: Race[] }> {
  return MONTHS.map((_, i) => MONTHS[(startMonth + i) % 12])
    .map((month) => ({
      month,
      races: races
        .filter((race) => race.month === month)
        .sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .filter((group) => group.races.length > 0);
}
