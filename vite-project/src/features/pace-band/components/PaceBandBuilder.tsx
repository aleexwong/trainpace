import { Component, Suspense, lazy, useState, type ReactNode } from "react";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { MAX_WRIST_MM, MIN_WRIST_MM, RACES } from "../band-math";
import { usePaceBand } from "../hooks/usePaceBand";
import type { RaceId } from "../types";
import { BandFlat } from "./BandFlat";
import { Picker, PickerRow, TimePicker } from "./PickerRow";

const WristView = lazy(() => import("./WristView"));

const RACE_OPTIONS = (Object.keys(RACES) as RaceId[]).map((value) => ({ value, label: RACES[value].label }));

const cm = (mm: number) => `${mm / 10} cm`;
const inches = (mm: number) => `${(mm / 25.4).toFixed(1)} in`;

/** The 3D file can fail to download. The runner still gets the band. */
class ViewBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function PaceBandBuilder() {
  const { race, setRace, hours, setHours, hourOptions, minutes, setMinutes, minuteOptions, seconds, setSeconds, secondOptions, split, setSplit, splitOptions, wristMm, setWristMm, band, print, save } =
    usePaceBand();
  const [showHelp, setShowHelp] = useState(false);

  return (
    <div className="mx-auto max-w-5xl px-4 py-4 text-left lg:py-10">
      <h1 className="mb-3 text-2xl font-bold lg:mb-5">Pace Band</h1>

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem] lg:items-center lg:gap-10">
        <div className="relative h-[min(15rem,32svh)] min-w-0 overflow-hidden rounded-2xl bg-slate-200 lg:h-[460px]">
          <ViewBoundary fallback={<BandFlat band={band} />}>
            <Suspense fallback={null}>
              <WristView band={band} />
            </Suspense>
          </ViewBoundary>
          <span data-testid="band-size" className="pointer-events-none absolute bottom-2 right-2 rounded-md bg-white px-1.5 py-0.5 text-xs text-gray-600">
            Band {band.lengthMm / 10} × {cm(band.widthMm)}
          </span>
        </div>

        <div className="min-w-0 space-y-4 lg:space-y-6">
          <div>
            <div className="flex h-8 items-center justify-between">
              <button
                type="button"
                aria-expanded={showHelp}
                aria-label="Wrist size, how to measure"
                onClick={() => setShowHelp(!showHelp)}
                className="flex h-full items-center gap-1.5 p-0 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Wrist size
                <Info className="h-4 w-4 text-gray-500" aria-hidden="true" />
              </button>
              <span data-testid="wrist-size" className="font-display text-lg font-semibold tabular-nums">
                {cm(wristMm)} ({inches(wristMm)})
              </span>
            </div>
            {showHelp && (
              <p className="text-sm text-gray-600">
                Wrap a string around your wrist where you wear a watch. Then measure the string.
              </p>
            )}
            <Slider
              thumbLabel="Wrist size"
              thumbValueText={cm(wristMm)}
              min={MIN_WRIST_MM}
              max={MAX_WRIST_MM}
              step={5}
              value={[wristMm]}
              onValueChange={([v]) => setWristMm(v)}
              className="h-10"
            />
          </div>

          <div className="divide-y divide-gray-200 rounded-2xl bg-gray-100">
            <PickerRow label="Race">
              <Picker label="Race" value={race} options={RACE_OPTIONS} onChange={setRace} />
            </PickerRow>
            <PickerRow label="Goal time">
              <TimePicker
                hours={{ label: "Goal hours", value: hours, options: hourOptions, onChange: setHours }}
                minutes={{ label: "Goal minutes", value: minutes, options: minuteOptions, onChange: setMinutes }}
                seconds={{ label: "Goal seconds", value: seconds, options: secondOptions, onChange: setSeconds }}
              />
            </PickerRow>
            <PickerRow label="Times">
              <Picker label="Times" value={split} options={splitOptions} onChange={setSplit} />
            </PickerRow>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={save} className="h-12 rounded-2xl text-base">
              Save PDF
            </Button>
            <Button onClick={print} className="h-12 rounded-2xl text-base">
              Print band
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
