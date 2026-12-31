/**
 * Race Splits
 * Split times for the race the runner entered, at an even pace or with a
 * faster second half.
 */

import { useMemo, useState } from "react";
import { Printer } from "lucide-react";
import ReactGA from "react-ga4";
import { Button } from "@/components/ui/button";
import { formatPace, formatTime } from "@/features/vdot-calculator/vdot-math";
import type { DistanceUnitPreference } from "@/lib/distanceUnit";
import { printPaceBand } from "@/lib/paceBand";
import { buildSplits, fasterSecondHalf } from "@/lib/splits";
import { cn } from "@/lib/utils";

interface RaceSplitsProps {
  distanceKm: number;
  totalSeconds: number;
  /** Distance as the runner entered it, e.g. "42.2 km". */
  raceDistance: string;
  unit: DistanceUnitPreference;
}

const STRATEGIES = [
  { label: "Even pace", percent: 0 },
  { label: "Second half 2% faster", percent: 2 },
];

const COLLAPSED_ROWS = 10;

export function RaceSplits({ distanceKm, totalSeconds, raceDistance, unit }: RaceSplitsProps) {
  const [percent, setPercent] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const splits = useMemo(
    () => buildSplits(distanceKm, unit, fasterSecondHalf(distanceKm, totalSeconds, percent)),
    [distanceKm, totalSeconds, unit, percent]
  );

  // An 800m or 1K race has no splits to show.
  if (splits.length < 2) return null;

  const visible = showAll ? splits : splits.slice(0, COLLAPSED_ROWS);

  const handlePrint = () => {
    printPaceBand({ race: raceDistance, unit, splits });
    ReactGA.event({ category: "Pace Calculator", action: "Printed Pace Band" });
  };

  return (
    <section className="mt-8 text-left" aria-labelledby="race-splits-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="race-splits-heading" className="text-lg font-semibold text-gray-900">
          Race splits
        </h3>
        <Button variant="outline" onClick={handlePrint}>
          <Printer aria-hidden="true" />
          Print pace band
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Pacing">
        {STRATEGIES.map((strategy) => (
          <button
            key={strategy.percent}
            type="button"
            aria-pressed={percent === strategy.percent}
            onClick={() => setPercent(strategy.percent)}
            className={cn(
              "px-3 py-1.5 text-sm rounded-lg transition-colors",
              percent === strategy.percent
                ? "bg-emerald-100 text-emerald-800"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            )}
          >
            {strategy.label}
          </button>
        ))}
      </div>

      <table className="mt-4 w-full text-sm font-display tabular-nums" data-testid="race-splits">
        <thead>
          <tr className="text-gray-600">
            <th scope="col" className="py-2 text-left font-medium">{unit}</th>
            <th scope="col" className="py-2 text-right font-medium">Pace per {unit}</th>
            <th scope="col" className="py-2 text-right font-medium">Time</th>
          </tr>
        </thead>
        <tbody>
          {visible.map((split) => (
            <tr key={split.label} className="border-t border-gray-100 text-gray-900">
              <th scope="row" className="py-2 text-left font-medium">{split.label}</th>
              <td className="py-2 text-right">{formatPace(split.paceSeconds)}</td>
              <td className="py-2 text-right">{formatTime(split.elapsedSeconds)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {splits.length > COLLAPSED_ROWS && (
        <Button variant="ghost" className="mt-2 w-full" onClick={() => setShowAll(!showAll)}>
          {showAll ? "Show fewer splits" : "Show all splits"}
        </Button>
      )}
    </section>
  );
}
