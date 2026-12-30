import { useEffect, useState } from "react";

import { hasRaceGuide, loadRaceGuide, type RaceGuide } from "../raceGuides";

/**
 * The researched guide for a race page, loaded on demand (one small chunk per
 * race). `guide` is undefined while loading, when disabled, or when the race has
 * none; `loading` lets the page hold its place until the guide arrives.
 */
export function useRaceGuide(slug: string | undefined, enabled: boolean) {
  const [result, setResult] = useState<{ slug: string; guide?: RaceGuide }>();
  const wanted = slug && enabled && hasRaceGuide(slug) ? slug : undefined;

  useEffect(() => {
    if (!wanted) return;
    let cancelled = false;
    // A guide that fails to load only means the page shows less; never break it.
    loadRaceGuide(wanted)
      .catch(() => undefined)
      .then((guide) => {
        if (!cancelled) setResult({ slug: wanted, guide });
      });
    return () => {
      cancelled = true;
    };
  }, [wanted]);

  const current = result?.slug === wanted ? result : undefined;
  return { guide: current?.guide, loading: Boolean(wanted) && !current };
}
