/**
 * Pace Results Display Component
 * Shows calculated training paces in a clean card layout
 */

import { useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Copy, Download, Save } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { PaceResults, PaceUnit } from "../types";
import { adjustPaceForTerrain } from "../utils";
import { RaceSplits } from "./RaceSplits";

interface PaceResultsDisplayProps {
  results: PaceResults;
  raceDistance: string;
  raceTime: string;
  distanceKm: number;
  totalSeconds: number;
  paceType: PaceUnit;
  onEdit: () => void;
  onCopy: () => void;
  onDownload: () => void;
  onPaceTypeChange: (paceType: PaceUnit) => void;
  onSave?: () => void;
  onShare?: () => void;
  isSaving?: boolean;
  isSaved?: boolean;
  shareCopied?: boolean;
}

const PACE_DESCRIPTIONS: Record<string, string> = {
  race: "Your target race pace",
  easy: "Easy/Recovery runs",
  tempo: "Threshold training",
  interval: "High-intensity intervals",
  maximum: "Near-maximal effort",
  speed: "Speed work",
  xlong: "Long runs",
  yasso: "Marathon-specific workout",
};

export function PaceResultsDisplay({
  results,
  raceDistance,
  raceTime,
  distanceKm,
  totalSeconds,
  paceType,
  onEdit,
  onCopy,
  onDownload,
  onPaceTypeChange,
  onSave,
  onShare,
  isSaving = false,
  isSaved = false,
  shareCopied = false,
}: PaceResultsDisplayProps) {
  const isPaceKm = paceType === "km";
  const [terrainMode, setTerrainMode] = useState<"flat" | "hilly">("flat");

  const handlePaceToggle = () => {
    onPaceTypeChange(isPaceKm ? "Miles" : "km");
  };

  const handleTerrainToggle = () => {
    setTerrainMode((prev) => (prev === "flat" ? "hilly" : "flat"));
  };

  return (
    <Card className="bg-white shadow-lg">
      <CardContent className="p-4 sm:p-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 sm:mb-6 gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-gray-900">
              Your Training Paces 🎯
            </h2>
            {/* The VDOT calculator gives different zones for the same race:
                name the model so the two don't look like contradictions. */}
            <p className="mt-1 text-xs text-gray-600">
              Quick estimate: fixed percentages of your race pace.{" "}
              <Link to="/vdot" className="font-medium text-emerald-700 underline underline-offset-2">
                VDOT calculator
              </Link>{" "}
              uses Jack Daniels&apos; model instead, so its zones differ.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* Pace Toggle */}
            <button
              type="button"
              className="relative w-36 sm:w-40 h-9 sm:h-10 bg-purple-100 rounded-full cursor-pointer overflow-hidden"
              onClick={handlePaceToggle}
              title="Toggle pace display unit"
              aria-label={`Pace unit: ${isPaceKm ? "min/km" : "min/mi"}. Switch unit`}
            >
              <div
                className={`absolute top-0.5 sm:top-1 left-0.5 sm:left-1 w-[calc(50%-0.25rem)] h-8 sm:h-8 bg-purple-600 rounded-full shadow-md transform transition-transform duration-300 ease-in-out ${
                  !isPaceKm ? "translate-x-full" : "translate-x-0"
                }`}
              />
              <div className="absolute inset-0 flex items-center">
                <div
                  className={`w-1/2 text-center text-xs font-medium transition-colors ${
                    isPaceKm ? "text-white" : "text-purple-700"
                  }`}
                >
                  min/km
                </div>
                <div
                  className={`w-1/2 text-center text-xs font-medium transition-colors ${
                    !isPaceKm ? "text-white" : "text-purple-700"
                  }`}
                >
                  min/mi
                </div>
              </div>
            </button>

            {/* Terrain Toggle */}
            <button
              type="button"
              className="relative w-32 sm:w-36 h-9 sm:h-10 bg-orange-100 rounded-full cursor-pointer overflow-hidden"
              onClick={handleTerrainToggle}
              title="Toggle terrain adjustment"
              aria-label={`Terrain: ${terrainMode}. Switch terrain`}
            >
              <div
                className={`absolute top-0.5 sm:top-1 left-0.5 sm:left-1 w-[calc(50%-0.25rem)] h-8 sm:h-8 bg-orange-600 rounded-full shadow-md transform transition-transform duration-300 ease-in-out ${
                  terrainMode === "hilly" ? "translate-x-full" : "translate-x-0"
                }`}
              />
              <div className="absolute inset-0 flex items-center">
                <div
                  className={`w-1/2 text-center text-xs font-medium transition-colors ${
                    terrainMode === "flat" ? "text-white" : "text-orange-700"
                  }`}
                >
                  Flat
                </div>
                <div
                  className={`w-1/2 text-center text-xs font-medium transition-colors ${
                    terrainMode === "hilly" ? "text-white" : "text-orange-700"
                  }`}
                >
                  Hilly
                </div>
              </div>
            </button>

            {/* Action Buttons */}
            <button
              onClick={onEdit}
              className="px-3 sm:px- py-1.5 sm:py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              ← Edit
            </button>
            <button
              onClick={onCopy}
              className="p-1.5 sm:p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 transition-colors"
              title="Copy Plan"
              aria-label="Copy plan"
            >
              <Copy className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-600" />
            </button>
            <button
              onClick={onDownload}
              className="p-1.5 sm:p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 transition-colors"
              title="Download Plan"
              aria-label="Download plan"
            >
              <Download className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-600" />
            </button>
            {onShare && (
              <button
                onClick={onShare}
                className="px-3 sm:px-4 py-1.5 sm:py-2 text-sm font-medium rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors"
                title="Copy share link"
              >
                {shareCopied ? "✓ Copied!" : "Share"}
              </button>
            )}
            {onSave && (
              <button
                onClick={onSave}
                disabled={isSaving || isSaved}
                className={`px-3 sm:px-4 py-1.5 sm:py-2 text-sm font-medium rounded-lg transition-all flex items-center gap-1.5 ${
                  isSaved
                    ? "bg-green-100 text-green-700 cursor-not-allowed"
                    : isSaving
                    ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                    : "bg-gradient-to-r from-purple-600 to-emerald-600 text-white hover:from-purple-700 hover:to-emerald-700 shadow-md hover:shadow-lg"
                }`}
                title={isSaved ? "Saved!" : "Save to Dashboard"}
              >
                <Save className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">
                  {isSaved ? "Saved!" : isSaving ? "Saving..." : "Save"}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Race Summary */}
        <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-emerald-50 rounded-xl">
          <p className="text-xs sm:text-sm text-emerald-800">
            <strong>Race:</strong> {raceDistance} in {raceTime}
            {terrainMode === "hilly" && (
              <span className="ml-2 px-2 py-0.5 bg-orange-200 text-orange-800 rounded text-xs font-semibold">
                ⛰️ Hilly Terrain ({isPaceKm ? "+19s/km" : "+30s/mi"})
              </span>
            )}
          </p>
        </div>

        {/* Pace Cards Grid - Responsive Layout */}
        <div className="space-y-2 md:space-y-0 md:grid md:grid-cols-2 md:gap-4">
          {Object.entries(results)
            .filter(([key]) => key !== "heartRateZones" && key !== "adjustments")
            .map(([key, value]) => {
              const displayName = key === "xlong" ? "Long Run" : key;
              const adjustedValue = adjustPaceForTerrain(value as string, terrainMode, paceType);

              return (
                <div
                  key={key}
                  className={`flex md:block items-center justify-between p-3 md:p-5 rounded-lg md:rounded-xl border transition-all ${
                    terrainMode === "hilly"
                      ? "bg-gradient-to-r md:bg-gradient-to-br from-orange-50 to-yellow-50 border-orange-100 hover:border-orange-200 md:hover:shadow-md"
                      : "bg-gradient-to-r md:bg-gradient-to-br from-emerald-50 to-purple-50 border-emerald-100 hover:border-emerald-200 md:hover:shadow-md"
                  }`}
                >
                  <div className="flex-1 md:flex-none min-w-0 md:min-w-full">
                    <h3 className="text-sm sm:text-base md:text-lg font-semibold text-gray-900 capitalize truncate md:whitespace-normal md:mb-2">
                      {displayName}
                    </h3>
                    <p className="text-xs md:text-sm text-gray-600 truncate md:whitespace-normal md:mb-3">
                      {PACE_DESCRIPTIONS[key]}
                    </p>
                  </div>
                  <div className={`text-base sm:text-lg md:text-2xl font-bold ml-3 md:ml-0 whitespace-nowrap ${
                    terrainMode === "hilly" ? "text-orange-700" : "text-emerald-700"
                  }`}>
                    {adjustedValue}
                  </div>
                </div>
              );
            })}
        </div>

        <RaceSplits
          distanceKm={distanceKm}
          totalSeconds={totalSeconds}
          raceDistance={raceDistance}
          unit={isPaceKm ? "km" : "mi"}
        />

        {/* Heart Rate Zones Section */}
        {results.heartRateZones && (
          <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-xl">
            <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
              ❤️ Heart Rate Zones
              <span className="text-sm font-normal text-gray-600">
                (Max HR: {results.heartRateZones.maxHR} bpm)
              </span>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="text-gray-400 cursor-help text-base">ⓘ</span>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Calculated using the formula: Max HR = 220 - age</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 bg-white rounded-lg">
                <p className="text-sm font-medium text-gray-700">Easy Pace</p>
                <p className="text-base font-semibold text-green-700">
                  {results.heartRateZones.easyZone}
                </p>
              </div>
              <div className="p-3 bg-white rounded-lg">
                <p className="text-sm font-medium text-gray-700">Tempo Pace</p>
                <p className="text-base font-semibold text-yellow-700">
                  {results.heartRateZones.tempoZone}
                </p>
              </div>
              <div className="p-3 bg-white rounded-lg">
                <p className="text-sm font-medium text-gray-700">Intervals</p>
                <p className="text-base font-semibold text-orange-700">
                  {results.heartRateZones.intervalZone}
                </p>
              </div>
              <div className="p-3 bg-white rounded-lg">
                <p className="text-sm font-medium text-gray-700">Maximum Effort</p>
                <p className="text-base font-semibold text-red-700">
                  {results.heartRateZones.maximumZone}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Pace Adjustments Section */}
        {results.adjustments?.weather && (
          <div className="mt-6">
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
              <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
                🌡️ Weather Adjustment
              </h3>
              <p className="text-sm text-gray-700">
                {results.adjustments.weather.message}
              </p>
              {results.adjustments.weather.adjustedEasyPace && (
                <div className="mt-2 p-2 bg-white rounded-lg">
                  <p className="text-xs text-gray-600">Adjusted Easy Pace:</p>
                  <p className="text-base font-semibold text-red-700">
                    {results.adjustments.weather.adjustedEasyPace}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Info Box */}
        <div className="mt-4 sm:mt-6 p-3 sm:p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-xs sm:text-sm text-yellow-800">
            💡 <strong>Training Tip:</strong> These paces are guidelines based
            on your race performance. Use the toggles above to switch between pace units
            (min/km or min/mi) and terrain types (flat or hilly). Hilly terrain adds ~30s
            per mile to all paces.
          </p>
        </div>

        {/* Training Plan CTA */}
        <TrainingPlanCta results={results} />
      </CardContent>
    </Card>
  );
}

function TrainingPlanCta({ results }: { results: PaceResults }) {
  const params = new URLSearchParams({
    easy: results.easy,
    tempo: results.tempo,
    interval: results.interval,
    race: results.race,
  });

  return (
    <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-4">
      <div>
        <div className="text-sm font-semibold text-emerald-800">Ready to train?</div>
        <div className="text-xs text-emerald-700 mt-0.5">
          Build a full training plan using these paces.
        </div>
      </div>
      <a
        href={`/plan?${params.toString()}`}
        className="flex-shrink-0 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 text-sm transition-colors whitespace-nowrap"
      >
        Build plan →
      </a>
    </div>
  );
}
