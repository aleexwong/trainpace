import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useSearchParams } from "react-router-dom";
import { ChevronRight, Search } from "lucide-react";

import RouteSketch from "@/components/utils/RouteSketch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import raceIndex from "@/data/race-index.json";
import {
  FEATURED_RACES,
  MONTHS,
  TERRAINS,
  filterRaces,
  groupByMonth,
  type Race,
} from "@/features/seo-pages/raceIndex";
import { STATIC_PAGE_TITLES } from "@/lib/seo/titles";

const RACES: Race[] = Object.entries(raceIndex.races).map(([slug, facts]) => ({ slug, ...facts }));

const tracks: Record<string, number[][]> = raceIndex.tracks;
const FEATURED = FEATURED_RACES.map((slug) => ({
  race: RACES.find((race) => race.slug === slug)!,
  points: tracks[slug].map(([lat, lng]) => ({ lat, lng })),
}));

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const FILTERS = [
  {
    key: "distance",
    label: "Distance",
    options: [
      { value: "marathon", label: "Marathon" },
      { value: "half", label: "Half marathon" },
    ],
  },
  {
    key: "month",
    label: "Month",
    options: MONTHS.map((month) => ({ value: month, label: month })),
  },
  {
    key: "terrain",
    label: "Terrain",
    options: TERRAINS.map((terrain) => ({ value: terrain, label: capitalize(terrain) })),
  },
];

/** Whole months are shown until the list reaches this many races. */
const INITIAL_RACES = 20;

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2";

export default function RaceIndex() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [showAll, setShowAll] = useState(false);
  const widgetContainerRef = useRef<HTMLDivElement>(null);

  // Inject the Sally widget script on mount, clean it up on unmount.
  useEffect(() => {
    const container = widgetContainerRef.current;
    if (!container) return;

    const script = document.createElement("script");
    script.src = "https://sally.monster/widget.js";
    script.async = true;
    script.setAttribute("data-org-key", "pk_cb7f48d4fd7c42c69b58399870891c08");
    container.appendChild(script);

    return () => {
      container.removeChild(script);
    };
  }, []);

  const get = (key: string) => searchParams.get(key) ?? "";
  const filters = {
    q: get("q"),
    distance: get("distance"),
    month: get("month"),
    terrain: get("terrain"),
  };
  const isFiltering = Object.values(filters).some((value) => value.trim());

  const setFilter = (key: string, value: string) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true }
    );

  const clearFilters = () =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        Object.keys(filters).forEach((key) => next.delete(key));
        return next;
      },
      { replace: true }
    );

  const matches = filterRaces(RACES, filters);
  const groups = groupByMonth(matches, new Date().getMonth());
  let shown = 0;
  const visibleGroups = showAll
    ? groups
    : groups.filter((group) => {
        const visible = shown < INITIAL_RACES;
        shown += group.races.length;
        return visible;
      });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 text-left sm:px-6 lg:py-10">
      <Helmet>
        <title>{STATIC_PAGE_TITLES["/race"]}</title>
        <meta
          name="description"
          content="Race prep pages for popular running events. Get pacing targets, fueling basics, and course elevation strategy using TrainPace free tools."
        />
        <link rel="canonical" href="https://trainpace.com/race" />
      </Helmet>

      <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
        Race Prep Guides
      </h1>

      <div className="mt-6 grid gap-8 lg:mt-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12">
        <aside>
          <form
            role="search"
            aria-label="Races"
            onSubmit={(e) => e.preventDefault()}
            className="grid grid-cols-3 gap-x-2 gap-y-4 lg:sticky lg:top-24 lg:grid-cols-1 lg:gap-y-5"
          >
            <div className="col-span-3 lg:col-span-1">
              <Label htmlFor="race-search">Search</Label>
              <div className="relative mt-1.5">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
                />
                <Input
                  id="race-search"
                  type="search"
                  value={filters.q}
                  onChange={(e) => setFilter("q", e.target.value)}
                  placeholder="Race or city"
                  className="h-10 border-gray-300 bg-white pl-9 shadow-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                />
              </div>
            </div>

            {FILTERS.map(({ key, label, options }) => (
              <div key={key} className="min-w-0">
                <Label htmlFor={`race-${key}`}>{label}</Label>
                <select
                  id={`race-${key}`}
                  value={get(key)}
                  onChange={(e) => setFilter(key, e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-md border border-gray-300 bg-white px-2 text-base focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 md:text-sm"
                >
                  <option value="">Any</option>
                  {options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}

            {isFiltering && (
              <Button
                type="button"
                variant="outline"
                onClick={clearFilters}
                className="col-span-3 lg:col-span-1"
              >
                Clear filters
              </Button>
            )}
          </form>
        </aside>

        <div className="min-w-0">
          <p className="sr-only" aria-live="polite">
            {isFiltering ? `${matches.length} ${matches.length === 1 ? "race" : "races"} found` : ""}
          </p>

          {!isFiltering && (
            <ul className="mb-12 grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4">
              {FEATURED.map(({ race, points }) => (
                <li key={race.slug}>
                  <a href={`/race/${race.slug}`} className={`group block rounded-lg ${focusRing}`}>
                    <div className="aspect-[4/3] overflow-hidden rounded-lg">
                      <RouteSketch
                        routePoints={points}
                        routeName={race.name}
                        lineColor="#059669"
                        lineWidth={5}
                        showStartEnd={false}
                        className="bg-stone-100 p-2 transition-colors group-hover:bg-emerald-50"
                      />
                    </div>
                    <div className="mt-2 font-semibold leading-snug text-gray-900">{race.name}</div>
                    <div className="text-sm text-gray-600">{race.month}</div>
                  </a>
                </li>
              ))}
            </ul>
          )}

          {visibleGroups.map((group) => (
            <section key={group.month} className="mb-8">
              <h2 className="mb-1 text-xl font-bold text-gray-900">{group.month}</h2>
              <ul>
                {group.races.map((race) => (
                  <li key={race.slug}>
                    <a
                      href={`/race/${race.slug}`}
                      className={`-mx-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 rounded-md px-3 py-2.5 transition-colors hover:bg-stone-100 sm:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_7rem_auto] ${focusRing}`}
                    >
                      <span className="font-medium text-gray-900">{race.name}</span>
                      <span className="col-start-1 text-sm text-gray-600 sm:col-start-auto">
                        {race.place}
                      </span>
                      <span className="hidden text-sm text-gray-600 sm:block">
                        {capitalize(race.terrain)}
                      </span>
                      <ChevronRight
                        aria-hidden="true"
                        className="col-start-2 row-span-2 row-start-1 h-4 w-4 text-gray-400 sm:col-start-auto sm:row-span-1 sm:row-start-auto"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          {visibleGroups.length < groups.length && (
            <Button type="button" variant="outline" onClick={() => setShowAll(true)}>
              Show all {matches.length} races
            </Button>
          )}

          {matches.length === 0 && (
            <p className="text-lg font-semibold text-gray-900">No races found</p>
          )}

          <p className="mt-8 text-gray-700">
            Race not listed?{" "}
            <a
              href="/elevation-finder"
              className="font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-800"
            >
              Upload its GPX file
            </a>{" "}
            to see the hills, or read the guides for a{" "}
            {[
              ["5k", "5K"],
              ["10k", "10K"],
              ["half-marathon", "half marathon"],
              ["marathon", "marathon"],
            ].map(([slug, label], i) => (
              <span key={slug}>
                {i > 0 && (i === 3 ? " or " : ", ")}
                <a
                  href={`/race/${slug}`}
                  className="font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-800"
                >
                  {label}
                </a>
              </span>
            ))}
            .
          </p>
        </div>
      </div>

      <div ref={widgetContainerRef} />
    </div>
  );
}
