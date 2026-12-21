/**
 * VdotCalculator — Main orchestrator component
 * Dashboard-style grid layout: everything visible at a glance, minimal scrolling.
 */

import { useRef, useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import { Clock, ArrowLeft } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

import type { VdotInputs } from "../types";
import { useVdotCalculator, buildTrainingZones, buildRacePredictions } from "../hooks/useVdotCalculator";
import { calculateVdot } from "../vdot-math";
import { VdotSeoHead } from "./VdotSeoHead";
import { VdotHero } from "./VdotHero";
import { DistanceSelector } from "./DistanceSelector";
import { TimeInput } from "./TimeInput";
import { VdotScoreWithExplorer } from "./VdotScoreWithExplorer";
import { TrainingZonesDisplay } from "./TrainingZonesDisplay";
import { RacePredictionsTable } from "./RacePredictionsTable";
import { SampleWorkouts } from "./SampleWorkouts";
import { VdotFaq } from "./VdotFaq";

export interface VdotCalculatorProps {
  initialInputs?: Partial<VdotInputs>;
  autoCalculate?: boolean;
}

export function VdotCalculator({ initialInputs, autoCalculate }: VdotCalculatorProps = {}) {
  const {
    inputs,
    result,
    errors,
    paceUnit,
    totalSeconds,
    vdotPreview,
    history,
    handleDistanceSelect,
    handleTimeChange,
    handleCalculate,
    handleReset,
    handlePaceUnitToggle,
    loadFromHistory,
    clearHistory,
  } = useVdotCalculator(initialInputs);

  const resultsRef = useRef<HTMLDivElement>(null);

  // Auto-calculate when arriving from a share link
  useEffect(() => {
    if (autoCalculate) {
      handleCalculate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // What-If slider state (lifted from VdotScoreWithExplorer so all sections react)
  const [offsetSeconds, setOffsetSeconds] = useState(0);
  const [copied, setCopied] = useState(false);

  const targetVdot = useMemo(() => {
    if (offsetSeconds === 0 || !result) return null;
    const targetSeconds = totalSeconds + offsetSeconds;
    if (targetSeconds <= 0) return null;
    return Math.round(calculateVdot(inputs.distanceMeters, targetSeconds) * 10) / 10;
  }, [offsetSeconds, totalSeconds, inputs.distanceMeters, result]);

  const targetZones = useMemo(() =>
    targetVdot ? buildTrainingZones(targetVdot) : null,
  [targetVdot]);

  const targetPredictions = useMemo(() =>
    targetVdot ? buildRacePredictions(targetVdot, paceUnit) : null,
  [targetVdot, paceUnit]);

  const onCalculate = () => {
    handleCalculate();
    setOffsetSeconds(0);
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  return (
    <>
      <VdotSeoHead />

      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50/30 p-4 md:p-6">
        {/* Wider container for dashboard layout */}
        <div className={result ? "max-w-7xl mx-auto" : "max-w-4xl mx-auto"}>
          {/* Hero — compact when showing results */}
          {!result ? (
            <VdotHero />
          ) : (
            /* Compact header bar in results mode */
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-3">
                <button
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-emerald-600 transition-colors bg-white rounded-lg px-3 py-2 shadow-sm border border-gray-200"
                >
                  <ArrowLeft className="w-4 h-4" />
                  New Calculation
                </button>
                <div>
                  <h1 className="text-lg font-bold text-gray-900">VDOT Dashboard</h1>
                  <p className="text-xs text-gray-500">
                    {inputs.distanceName} &middot; {(() => { const h = parseInt(inputs.hours || "0"); const m = parseInt(inputs.minutes || "0"); const s = parseInt(inputs.seconds || "0"); const parts = []; if (h > 0) parts.push(`${h}h`); if (m > 0) parts.push(`${m}m`); if (s > 0) parts.push(`${s}s`); return parts.join(" "); })()}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  const url = `${window.location.origin}/vdot?d=${encodeURIComponent(inputs.distanceMeters)}&t=${encodeURIComponent(totalSeconds)}`;
                  navigator.clipboard.writeText(url).then(() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }).catch(() => undefined);
                }}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-700 bg-white border border-slate-200 hover:border-emerald-300 rounded-lg transition-colors shadow-sm"
                title="Copy share link"
              >
                {copied ? "✓ Copied!" : "Share"}
              </button>
              <button
                type="button"
                className="relative shrink-0 w-32 h-8 bg-emerald-100 rounded-full cursor-pointer overflow-hidden select-none"
                onClick={handlePaceUnitToggle}
                title="Toggle pace display unit"
                aria-label={`Pace unit: ${paceUnit === "km" ? "min/km" : "min/mi"}. Switch unit`}
              >
                <div
                  className={`absolute top-0.5 left-0.5 w-[calc(50%-0.25rem)] h-7 bg-emerald-600 rounded-full shadow-md transform transition-transform duration-300 ease-in-out ${
                    paceUnit === "mi" ? "translate-x-full" : "translate-x-0"
                  }`}
                />
                <div className="absolute inset-0 flex items-center">
                  <div className={`w-1/2 text-center text-xs font-semibold transition-colors ${paceUnit === "km" ? "text-white" : "text-emerald-700"}`}>
                    min/km
                  </div>
                  <div className={`w-1/2 text-center text-xs font-semibold transition-colors ${paceUnit === "mi" ? "text-white" : "text-emerald-700"}`}>
                    min/mi
                  </div>
                </div>
              </button>
            </div>
          )}

          {/* Main content */}
          {!result ? (
            /* ─── INPUT STATE ─── */
            <div className="space-y-6">
              <Card className="bg-white shadow-lg border-0 rounded-2xl overflow-hidden">
                <CardContent className="p-6 sm:p-8 space-y-8">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-1">
                      Enter a Recent Race Result
                    </h2>
                    <p className="text-sm text-gray-500">
                      Select your race distance and finish time below
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <DistanceSelector
                      selectedMeters={inputs.distanceMeters}
                      onSelect={handleDistanceSelect}
                      error={errors.distance}
                    />

                    <TimeInput
                      inputs={inputs}
                      onTimeChange={handleTimeChange}
                      onCalculate={onCalculate}
                      vdotPreview={vdotPreview}
                      error={errors.time}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Calculation history */}
              {history.length > 0 && (
                <div className="px-1">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                      Recent Calculations
                    </p>
                    <button
                      onClick={clearHistory}
                      className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {history.map((entry, idx) => (
                      <button
                        key={idx}
                        onClick={() => loadFromHistory(entry)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 rounded-full text-xs hover:border-emerald-300 hover:bg-emerald-50 transition-all shadow-sm"
                      >
                        <Clock className="w-3 h-3 text-gray-400" />
                        <span className="font-medium text-gray-700">{entry.distanceName}</span>
                        <span className="text-gray-400">{entry.timeFormatted}</span>
                        <span className="font-bold text-emerald-600">{entry.vdot}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* ─── RESULTS DASHBOARD ─── */
            <div ref={resultsRef} className="scroll-mt-20">
              {/*
                Dashboard grid:
                ┌──────────────┬───────────────────┐
                │  VDOT Score   │  Training Zones   │
                │  (gauge+what │                   │
                │   if)         │  Race Predictions │
                ├──────────────┤                   │
                │  Workouts     │                   │
                │  (4 cards)    │                   │
                └──────────────┴───────────────────┘
              */}

              {/* Score/Workouts + Zones/Race Predictions (side by side on lg) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                {/* Left: Combined Score + What-If + Workouts stacked */}
                <div className="lg:col-span-5 flex flex-col gap-4">
                  <VdotScoreWithExplorer
                    result={result}
                    inputs={inputs}
                    totalSeconds={totalSeconds}
                    offsetSeconds={offsetSeconds}
                    onOffsetChange={setOffsetSeconds}
                    compact
                  />
                  <div className="flex-1">
                    <SampleWorkouts
                      zones={targetZones || result.trainingZones}
                      paceUnit={paceUnit}
                      compact
                    />
                  </div>
                </div>

                {/* Right: Training Zones + Race Predictions stacked */}
                <div className="lg:col-span-7 flex flex-col gap-4">
                  <TrainingZonesDisplay
                    zones={targetZones || result.trainingZones}
                    paceUnit={paceUnit}
                    vdot={targetVdot || result.vdot}
                    onTogglePaceUnit={handlePaceUnitToggle}
                    compact
                  />
                  <div className="flex-1">
                    <RacePredictionsTable
                      predictions={targetPredictions || result.racePredictions}
                      inputDistanceName={inputs.distanceName}
                      compact
                    />
                  </div>
                </div>
              </div>

              {/* Build Training Plan CTA */}
              {(() => {
                const activeZones = targetZones || result.trainingZones;
                const easyPace = activeZones.find((z) => z.shortName === "E")?.pacePerKm ?? "";
                const tempoPace = activeZones.find((z) => z.shortName === "T")?.pacePerKm ?? "";
                const intervalPace = activeZones.find((z) => z.shortName === "I")?.pacePerKm ?? "";
                const racePace = activeZones.find((z) => z.shortName === "M")?.pacePerKm ?? "";
                const planUrl = `/plan?easy=${encodeURIComponent(easyPace)}&tempo=${encodeURIComponent(tempoPace)}&interval=${encodeURIComponent(intervalPace)}&race=${encodeURIComponent(racePace)}&source=vdot`;
                return (
                  <div className="mt-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg">
                    <div>
                      <p className="text-white font-bold text-lg leading-tight">
                        Ready to train for your goal?
                      </p>
                      <p className="text-emerald-100 text-sm mt-0.5">
                        Build a personalized week-by-week training plan using your VDOT {targetVdot || result.vdot} paces.
                      </p>
                    </div>
                    <Link
                      to={planUrl}
                      className="flex-shrink-0 inline-flex items-center gap-2 bg-white text-emerald-700 font-bold px-5 py-2.5 rounded-xl hover:bg-emerald-50 transition-colors shadow-sm whitespace-nowrap"
                    >
                      Build Training Plan →
                    </Link>
                  </div>
                );
              })()}
            </div>
          )}

          {/* FAQ — always visible for SEO */}
          <div className="mt-12 space-y-6">
            <VdotFaq />

            {/* Related Tools */}
            <Card className="bg-white rounded-2xl shadow-sm border-0">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">
                  Related Tools
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  <Link
                    to="/calculator"
                    className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-100 hover:border-emerald-300 hover:shadow-sm transition-all"
                  >
                    <span className="text-2xl">&#9201;&#65039;</span>
                    <div>
                      <p className="font-medium text-gray-900">Pace Calculator</p>
                      <p className="text-sm text-gray-600">Training paces from any race time</p>
                    </div>
                  </Link>
                  <Link
                    to="/fuel"
                    className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-100 hover:border-emerald-300 hover:shadow-sm transition-all"
                  >
                    <span className="text-2xl">&#9889;</span>
                    <div>
                      <p className="font-medium text-gray-900">Fuel Planner</p>
                      <p className="text-sm text-gray-600">Race-day nutrition strategy</p>
                    </div>
                  </Link>
                  <Link
                    to="/elevation-finder"
                    className="flex items-center gap-3 p-3 rounded-xl bg-orange-50 border border-orange-100 hover:border-orange-300 hover:shadow-sm transition-all"
                  >
                    <span className="text-2xl">&#9968;&#65039;</span>
                    <div>
                      <p className="font-medium text-gray-900">Elevation Finder</p>
                      <p className="text-sm text-gray-600">Course elevation analysis</p>
                    </div>
                  </Link>
                  <Link
                    to="/race"
                    className="flex items-center gap-3 p-3 rounded-xl bg-purple-50 border border-purple-100 hover:border-purple-300 hover:shadow-sm transition-all"
                  >
                    <span className="text-2xl">&#127941;</span>
                    <div>
                      <p className="font-medium text-gray-900">Race Guides</p>
                      <p className="text-sm text-gray-600">Marathon course previews &amp; tips</p>
                    </div>
                  </Link>
                  <Link
                    to="/simulate"
                    className="flex items-center gap-3 p-3 rounded-xl bg-blue-50 border border-blue-100 hover:border-blue-300 hover:shadow-sm transition-all"
                  >
                    <span className="text-2xl">&#128200;</span>
                    <div>
                      <p className="font-medium text-gray-900">Race Simulator</p>
                      <p className="text-sm text-gray-600">Split-by-split plan for any course</p>
                    </div>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
