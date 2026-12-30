/** The viewer's chosen elevation base pace (min/km), kept in this browser. */
export const BASE_PACE_KEY = "trainpace:elevationBasePace";

export const isBasePace = (pace: number) => pace >= 3 && pace <= 10;

export function readSavedBasePace(): number | null {
  const pace = Number(localStorage.getItem(BASE_PACE_KEY));
  return isBasePace(pace) ? pace : null;
}
