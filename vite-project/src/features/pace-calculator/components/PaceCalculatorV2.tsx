/**
 * Pace Calculator V2 - Main Orchestrator
 * Modern UI similar to fuel planner
 */

import { useState, useEffect, useMemo } from "react";
import { Helmet } from "react-helmet-async";
import { STATIC_PAGE_TITLES } from "@/lib/seo/titles";
import { Card, CardContent } from "@/components/ui/card";
import { Info, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { usePendingSave } from "@/hooks/usePendingSave";
import { useRevealOnShow } from "@/hooks/useRevealOnShow";
import { getPreferredUnit, savePreferredUnit } from "@/lib/distanceUnit";
import ReactGA from "react-ga4";
import { trackCalculatorUse } from "@/lib/trackCalculatorUse";
import { calculateVdot, isPlausibleRaceResult } from "@/features/vdot-calculator/vdot-math";

import type { PaceInputs, PaceResults, FormErrors, PaceUnit } from "../types";
import { usePaceCalculation } from "../hooks/usePaceCalculation";
import { usePacePlanPersistence } from "../hooks/usePacePlanPersistence";
import { timeToSeconds } from "../utils";
import { RaceDetailsForm } from "./RaceDetailsForm";
import { PaceResultsDisplay } from "./PaceResultsDisplay";
import { SavePlanDialog } from "./SavePlanDialog";
import { KM_PER_MILE, METERS_PER_MILE } from "@/lib/units";

const initialFormState: PaceInputs = {
  distance: "",
  units: "km",
  hours: "",
  minutes: "",
  seconds: "",
  paceType: "km",
  age: "",
  temperature: "",
};

export interface PaceCalculatorV2Props {
  seoMode?: "default" | "none";
  initialInputs?: Partial<PaceInputs>;
  autoCalculate?: boolean;
}

export function PaceCalculatorV2({
  seoMode = "default",
  initialInputs,
  autoCalculate: autoCalculateProp = false,
}: PaceCalculatorV2Props) {
  // Handle auto-save of pending plan after signup
  usePendingSave("pace");

  // Form state
  const [inputs, setInputs] = useState<PaceInputs>(() => ({
    ...initialFormState,
    paceType: getPreferredUnit() === "mi" ? "Miles" : "km",
    ...initialInputs,
  }));
  const [results, setResults] = useState<PaceResults | null>(null);
  const resultsRef = useRevealOnShow<HTMLDivElement>(!!results);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isCalculating, setIsCalculating] = useState(false);

  // Track which preset button was last clicked so we can show contextual chips
  const [selectedPresetName, setSelectedPresetName] = useState<string | null>(null);

  // When true the next valid calculation result is auto-committed (e.g. chip click)
  const [autoCalc, setAutoCalc] = useState(false);

  // UI state
  const [showInfo, setShowInfo] = useState(false);
  const [showPhilosophy, setShowPhilosophy] = useState(false);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  // Calculate paces using hook
  const calculation = usePaceCalculation(inputs);

  // Persistence hook for saving plans
  const { isSaving, isSaved, saveToDashboard, resetSaveState } =
    usePacePlanPersistence();

  // Live VDOT – updates as user types
  const liveVdot = useMemo(() => {
    if (errors.time) return null;

    const dist = parseFloat(inputs.distance);
    if (!dist || dist <= 0) return null;

    const minutes = parseInt(inputs.minutes || "0", 10);
    const seconds = parseInt(inputs.seconds || "0", 10);
    if (minutes >= 60 || seconds >= 60) return null;

    const totalSecs = timeToSeconds(inputs.hours, inputs.minutes, inputs.seconds);
    if (totalSecs <= 0) return null;
    const distMeters = inputs.units === "km" ? dist * 1000 : dist * METERS_PER_MILE;
    const vdot = calculateVdot(distMeters, totalSecs);
    if (!isPlausibleRaceResult(distMeters, totalSecs)) return null;
    return Math.round(vdot * 10) / 10;
  }, [inputs.distance, inputs.units, inputs.hours, inputs.minutes, inputs.seconds, errors.time]);

  // Auto-calculate when a suggested-time chip is tapped
  useEffect(() => {
    if (autoCalc && calculation.isValid && calculation.result) {
      setResults(calculation.result);
      setAutoCalc(false);
      toast({
        title: "Calculation Complete! ✨",
        description: "Your training paces have been calculated.",
        duration: 3000,
      });
      ReactGA.event({
        category: "Pace Calculator",
        action: "Calculated Paces",
        label: `${inputs.distance}${inputs.units} (suggested time)`,
      });
      trackCalculatorUse("pace");
    }
  }, [autoCalc, calculation.isValid, calculation.result, inputs.distance, inputs.units]);

  // Auto-update results when pace type changes (user is already on results screen)
  useEffect(() => {
    if (results && calculation.isValid && calculation.result) {
      setResults(calculation.result);
    }
  }, [inputs.paceType, calculation.isValid, calculation.result, results]);

  // Auto-calculate on mount when arriving from a share link
  useEffect(() => {
    if (autoCalculateProp && calculation.isValid && calculation.result) {
      setResults(calculation.result);
    }
    // Run once on mount only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track page view
  useEffect(() => {
    ReactGA.event({
      category: "Pace Calculator",
      action: "Page View",
      label: "User opened the Pace Calculator",
    });
  }, []);

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleInputChange = (e: { target: { name: string; value: string } }) => {
    const { name, value } = e.target;

    if (["hours", "minutes", "seconds"].includes(name)) {
      const numValue = value.replace(/\D/g, "");
      setInputs((prev) => ({ ...prev, [name]: numValue.slice(0, 2) }));
      return;
    }

    if (name === "distance") {
      setSelectedPresetName(null);
    }

    // Someone who enters a distance in miles wants paces in miles too.
    if (name === "units") {
      setInputs((prev) => ({ ...prev, paceType: value === "miles" ? "Miles" : "km" }));
      savePreferredUnit(value === "miles" ? "mi" : "km");
    }

    setInputs((prev) => ({ ...prev, [name]: value }));

    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  /** Called by distance preset buttons – now also tracks the preset name */
  const handlePreset = (distance: number, presetName: string) => {
    // Presets are in km. Keeping "miles" here turned a marathon into 42.2 miles.
    setInputs((prev) => ({ ...prev, distance: distance.toString(), units: "km" }));
    setSelectedPresetName(presetName);
    setErrors({});
  };

  /** Tapping a suggested-time chip fills HH/MM/SS and auto-calculates */
  const handleSuggestedTimeClick = (h: string, m: string, s: string) => {
    setInputs((prev) => ({
      ...prev,
      hours:   h === "0" ? "" : h,
      minutes: m,
      seconds: s,
    }));
    setErrors({});
    setAutoCalc(true);
  };

  /** Slider drag – decompose total seconds into HH/MM/SS fields */
  const handleSliderChange = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    setInputs((prev) => ({
      ...prev,
      hours:   h > 0 ? h.toString() : "",
      minutes: m.toString(),
      seconds: s.toString(),
    }));
  };

  const handleCalculate = () => {
    if (!calculation.isValid) {
      setErrors(calculation.errors as FormErrors);
      toast({
        title: "Validation Error",
        description: "Please check the form for errors.",
        variant: "destructive",
      });
      return;
    }

    setIsCalculating(true);

    try {
      if (calculation.result) {
        setResults(calculation.result);
        toast({
          title: "Calculation Complete! ✨",
          description: "Your training paces have been calculated.",
          duration: 3000,
        });

        ReactGA.event({
          category: "Pace Calculator",
          action: "Calculated Paces",
          label: `${inputs.distance}${inputs.units}`,
        });
        trackCalculatorUse("pace");
      }
    } catch (_error) {
      toast({
        title: "Calculation Error",
        description: "An error occurred while calculating paces.",
        variant: "destructive",
      });
    } finally {
      setIsCalculating(false);
    }
  };

  const handleEdit = () => {
    setResults(null);
    resetSaveState();
  };

  const handlePaceTypeChange = (newPaceType: PaceUnit) => {
    setInputs((prev) => ({ ...prev, paceType: newPaceType }));
    savePreferredUnit(newPaceType === "Miles" ? "mi" : "km");
    ReactGA.event({
      category: "Pace Calculator",
      action: "Changed Pace Type",
      label: newPaceType,
    });
  };

  const handleCopy = async () => {
    if (!results) return;

    const raceInfo = `${inputs.distance}${inputs.units} in ${inputs.hours}:${inputs.minutes}:${inputs.seconds}`;
    let text = `Training Paces for ${raceInfo}\n\n`;

    Object.entries(results).forEach(([key, value]) => {
      const displayName = key === "xlong" ? "Long Run" : key;
      text += `${displayName.charAt(0).toUpperCase() + displayName.slice(1)}: ${value}\n`;
    });

    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Copied to clipboard! 📋" });
      ReactGA.event({ category: "Pace Calculator", action: "Copied Plan" });
    } catch {
      toast({ title: "Failed to copy", variant: "destructive" });
    }
  };

  const handleDownload = () => {
    if (!results) return;

    const raceInfo = `${inputs.distance}${inputs.units} in ${inputs.hours}:${inputs.minutes}:${inputs.seconds}`;
    let text = `Training Paces for ${raceInfo}\n\n`;

    Object.entries(results).forEach(([key, value]) => {
      const displayName = key === "xlong" ? "Long Run" : key;
      text += `${displayName.charAt(0).toUpperCase() + displayName.slice(1)}: ${value}\n`;
    });

    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `training-paces-${inputs.distance}${inputs.units}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    toast({ title: "Download started! 💾" });
    ReactGA.event({ category: "Pace Calculator", action: "Downloaded Plan" });
  };

  const handleSave = async () => {
    if (!results) return;
    setShowSaveDialog(true);
  };

  const handleSaveConfirm = async (
    planName?: string,
    notes?: string,
    raceDate?: string
  ) => {
    if (!results) return;
    await saveToDashboard({ inputs, results, planName, notes, raceDate });
    setShowSaveDialog(false);
  };

  const distKm = inputs.units === "km"
    ? parseFloat(inputs.distance)
    : parseFloat(inputs.distance) * KM_PER_MILE;
  const totalSecs = timeToSeconds(inputs.hours, inputs.minutes, inputs.seconds);

  const handleShare = async () => {
    if (!isFinite(distKm) || distKm <= 0 || totalSecs <= 0) return;
    const url = `${window.location.origin}/calculator?d=${distKm.toFixed(4)}&t=${totalSecs}`;
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    } catch {
      toast({ title: "Could not copy link", variant: "destructive" });
    }
  };

  const getRaceTime = () => {
    const parts = [];
    if (inputs.hours)   parts.push(`${inputs.hours}h`);
    if (inputs.minutes) parts.push(`${inputs.minutes}m`);
    if (inputs.seconds) parts.push(`${inputs.seconds}s`);
    return parts.join(" ");
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  const Heading = seoMode === "none" ? "h2" : "h1";

  return (
    <>
      {seoMode !== "none" && (
        <Helmet>
          <title>{STATIC_PAGE_TITLES["/calculator"]}</title>
          <meta
            name="description"
            content="Free VDOT running pace calculator. Enter any race time to get Easy, Tempo, Threshold, and Interval training zones. Includes Yasso 800s and race predictor."
          />
          <link rel="canonical" href="https://trainpace.com/calculator" />
          <script type="application/ld+json">
            {JSON.stringify({
              "@context": "https://schema.org",
              "@type": "HowTo",
              name: "How to Calculate Your Running Training Paces",
              description:
                "Use your recent race time to calculate personalized training paces for Easy, Tempo, Threshold, and Interval runs using VDOT methodology.",
              totalTime: "PT1M",
              tool: { "@type": "HowToTool", name: "TrainPace Calculator" },
              step: [
                {
                  "@type": "HowToStep",
                  position: 1,
                  name: "Enter your race distance",
                  text: "Select or enter your recent race distance (5K, 10K, Half Marathon, or Marathon) using kilometers or miles.",
                },
                {
                  "@type": "HowToStep",
                  position: 2,
                  name: "Enter your finish time",
                  text: "Input your finish time in hours, minutes, and seconds from your recent race.",
                },
                {
                  "@type": "HowToStep",
                  position: 3,
                  name: "Calculate your paces",
                  text: "Click Calculate to get your personalized training zones: Easy, Tempo, Maximum, Speed, Extra Long, and Yasso 800s.",
                },
                {
                  "@type": "HowToStep",
                  position: 4,
                  name: "Save your plan (optional)",
                  text: "Save your training paces to your dashboard for easy reference during workouts.",
                },
              ],
            })}
          </script>
        </Helmet>
      )}

      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-purple-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <Heading className="text-4xl font-bold text-gray-900">⏱️ Pace Calculator</Heading>
            <button
              onClick={() => setShowInfo(!showInfo)}
              className="p-3 rounded-full bg-white shadow-md hover:shadow-lg transition-all"
              aria-label={showInfo ? "Hide information" : "Show information"}
            >
              <Info className="h-6 w-6 text-emerald-600" />
            </button>
          </div>

          {showInfo && (
            <Card className="mb-8 bg-white">
              <CardContent className="p-6">
                <h3 className="text-xl font-semibold mb-3">How It Works ⚡</h3>
                <p className="text-gray-700 mb-2">
                  Enter your recent race time and distance, and we'll calculate
                  your optimal training paces for different workout types.
                </p>
                <ul className="list-disc list-inside text-gray-600 space-y-1">
                  <li>Easy runs for recovery and endurance</li>
                  <li>Tempo runs for lactate threshold</li>
                  <li>Intervals for VO2 max improvement</li>
                  <li>Long runs for building stamina</li>
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Main Content */}
          <div className="max-w-4xl mx-auto space-y-8">
            {!results ? (
              <RaceDetailsForm
                inputs={inputs}
                errors={errors}
                onInputChange={handleInputChange}
                onPresetClick={handlePreset}
                onCalculate={handleCalculate}
                isCalculating={isCalculating}
                selectedPresetName={selectedPresetName}
                liveVdot={liveVdot}
                onSuggestedTimeClick={handleSuggestedTimeClick}
                onSliderChange={handleSliderChange}
              />
            ) : (
              <div ref={resultsRef} className="scroll-mt-20 outline-none" tabIndex={-1}>
              <PaceResultsDisplay
                results={results}
                raceDistance={`${inputs.distance} ${inputs.units}`}
                raceTime={getRaceTime()}
                distanceKm={distKm}
                totalSeconds={totalSecs}
                paceType={inputs.paceType}
                onEdit={handleEdit}
                onCopy={handleCopy}
                onDownload={handleDownload}
                onPaceTypeChange={handlePaceTypeChange}
                onSave={handleSave}
                onShare={handleShare}
                shareCopied={shareCopied}
                isSaving={isSaving}
                isSaved={isSaved}
              />
              </div>
            )}
          </div>

          {/* Training Philosophy */}
          <div className="mt-12 max-w-4xl mx-auto">
            <button
              onClick={() => setShowPhilosophy(!showPhilosophy)}
              className="w-full flex items-center justify-between p-4 bg-white rounded-xl shadow-md hover:shadow-lg transition-all"
            >
              <span className="text-lg font-semibold text-gray-900">Training Philosophy</span>
              {showPhilosophy ? (
                <ChevronUp className="h-5 w-5 text-gray-600" />
              ) : (
                <ChevronDown className="h-5 w-5 text-gray-600" />
              )}
            </button>

            {showPhilosophy && (
              <Card className="mt-2 bg-gray-50">
                <CardContent className="p-6 text-gray-700 space-y-3 text-left">
                  <p>
                    Training paces are calculated based on your current race
                    performance and established training principles.
                  </p>
                  <ul className="list-disc list-inside space-y-2 ml-4">
                    <li>
                      <strong>Easy Runs:</strong> 20-30% slower than race pace
                      for recovery and aerobic base building
                    </li>
                    <li>
                      <strong>Long Runs:</strong> Similar to easy pace but
                      sustained for longer duration
                    </li>
                    <li>
                      <strong>Tempo Runs:</strong> Comfortably hard, at your
                      VDOT threshold pace (about one-hour race effort)
                    </li>
                    <li>
                      <strong>Intervals:</strong> High-intensity efforts around
                      race pace or slightly faster
                    </li>
                    <li>
                      <strong>Speed Work:</strong> Near-maximal efforts for
                      developing top-end speed
                    </li>
                    <li>
                      <strong>Yasso 800s:</strong> Marathon-specific workout
                      matching your goal marathon time
                    </li>
                  </ul>
                  <p className="text-sm italic">
                    Remember: These are guidelines. Adjust based on how you
                    feel, weather conditions, and terrain.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Save Plan Dialog */}
        <SavePlanDialog
          isOpen={showSaveDialog}
          onClose={() => setShowSaveDialog(false)}
          onSave={handleSaveConfirm}
          isSaving={isSaving}
          raceDistance={`${inputs.distance} ${inputs.units}`}
          raceTime={getRaceTime()}
        />
      </div>
    </>
  );
}
