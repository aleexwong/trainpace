export type DistanceUnitPreference = "km" | "mi";

const KEY = "trainpace:unit";

// Not a bare "America/" match: that also covers Toronto and Mexico City, which use km.
const US_TIME_ZONE =
  /^(US\/.+|Pacific\/Honolulu|America\/(New_York|Detroit|Chicago|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Nome|Adak|Metlakatla|Yakutat|Menominee|(Indiana|Kentucky|North_Dakota)\/.+|Indianapolis|Louisville))$/;

/**
 * The unit the runner last picked, else a guess: miles for US English in a US
 * timezone, km for everyone else. Language alone is not enough,
 * because many browsers outside the US are set to en-US.
 */
export function getPreferredUnit(): DistanceUnitPreference {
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
  try {
    localStorage.setItem(KEY, unit);
  } catch {
    // Storage blocked: the choice lasts for this page only.
  }
}
