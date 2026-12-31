import type { DocTable } from "../../lib/llm/types";
import { formatPace, formatTime } from "../vdot-calculator/vdot-math";
import type { SeoPageConfig } from "../../lib/seo/types";
import { HALF_MARATHON_KM, KM_PER_MILE } from "../../lib/units";

/** Seconds between neighbouring rows of the finish-time chart. */
const stepFor = (km: number) => (km > 20 ? 300 : km > 9 ? 60 : 30);

const splitsFor = (km: number) =>
  km > 40 ? [5, 10, 15, 20, HALF_MARATHON_KM, 25, 30, 35, 40, km]
  : km > 20 ? [5, 10, 15, 20, km]
  : Array.from({ length: km }, (_, i) => i + 1);

/**
 * Pace chart (goal time ± 4 steps) and even splits for a goal-time page.
 * Empty for pages with no goal time in `initialInputs`.
 */
export function goalPaceTables(page: SeoPageConfig): DocTable[] {
  const i = page.initialInputs;
  if (!i?.distance || !i.minutes) return [];

  const km = Number(i.distance);
  const inputSeconds = Number(i.hours ?? 0) * 3600 + Number(i.minutes) * 60 + Number(i.seconds ?? 0);
  // Pages prefill 2:29:59 for "sub-2:30"; chart the round number people search.
  const goal = Math.round(inputSeconds / 60) * 60;
  const step = stepFor(km);

  return [
    {
      type: "table",
      caption: "Finish time to pace chart",
      headers: ["Finish time", "Pace per km", "Pace per mile"],
      rows: [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((n) => {
        const t = goal + n * step;
        return [formatTime(t), formatPace(t / km), formatPace((t / km) * KM_PER_MILE)];
      }),
    },
    {
      type: "table",
      caption: `Even splits for a ${formatTime(goal)} finish`,
      headers: ["Distance", "Elapsed time"],
      rows: splitsFor(km).map((d) => [
        d === km ? "Finish" : d === HALF_MARATHON_KM ? "Halfway" : `${d} km`,
        formatTime((goal * d) / km),
      ]),
    },
  ];
}
