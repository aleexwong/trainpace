import { useSyncExternalStore } from "react";

export type DistanceUnitPreference = "km" | "mi";

const KEY = "trainpace:unit";

/** Picked since this page loaded. Keeps working when storage is blocked. */
let picked: DistanceUnitPreference | undefined;
const listeners = new Set<() => void>();

// Not a bare "America/" match: that also covers Toronto and Mexico City, which use km.
const US_TIME_ZONE =
  /^(US\/.+|Pacific\/Honolulu|America\/(New_York|Detroit|Chicago|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Nome|Adak|Metlakatla|Yakutat|Menominee|(Indiana|Kentucky|North_Dakota)\/.+|Indianapolis|Louisville))$/;

/**
 * The unit the runner last picked, else a guess: miles for US English in a US
 * timezone, km for everyone else. Language alone is not enough,
 * because many browsers outside the US are set to en-US.
 */
export function getPreferredUnit(): DistanceUnitPreference {
  if (picked) return picked;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "km" || saved === "mi") return saved;
  } catch {
    // Storage blocked: use the guess.
  }
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
  return navigator.language === "en-US" && US_TIME_ZONE.test(timeZone) ? "mi" : "km";
}

export function savePreferredUnit(unit: DistanceUnitPreference) {
  picked = unit;
  try {
    localStorage.setItem(KEY, unit);
  } catch {
    // Storage blocked: the choice lasts until the page is reloaded.
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

/** The preferred unit, re-rendering every place that shows it when it changes. */
export function usePreferredUnit(): DistanceUnitPreference {
  return useSyncExternalStore(subscribe, getPreferredUnit);
}
