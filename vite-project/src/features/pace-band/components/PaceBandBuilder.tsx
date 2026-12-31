import { Component, Suspense, lazy, type ReactNode } from "react";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { MAX_WRIST_MM, MIN_WRIST_MM, RACES, SPLITS } from "../band-math";
import { usePaceBand } from "../hooks/usePaceBand";
import type { RaceId, SplitId } from "../types";
import { BandFlat } from "./BandFlat";
import { SegmentedControl } from "./SegmentedControl";

const WristView = lazy(() => import("./WristView"));

const options = <T extends string>(from: Record<T, { label: string }>) =>
  (Object.keys(from) as T[]).map((id) => ({ id, label: from[id].label }));
const RACE_OPTIONS = options<RaceId>(RACES);
const SPLIT_OPTIONS = options<SplitId>(SPLITS);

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
  const { race, setRace, time, setTime, error, split, setSplit, wristMm, setWristMm, turn, setTurn, band, download } =
    usePaceBand();

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 text-left lg:py-10">
      <h1 className="mb-5 text-2xl font-bold">Pace Band</h1>

      <div className="grid gap-6 lg:grid-cols-[20rem_1fr] lg:grid-rows-[auto_1fr] lg:gap-x-10">
        <div className="min-w-0 space-y-5">
          <SegmentedControl label="Race" options={RACE_OPTIONS} value={race} onChange={setRace} />

          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Goal time</legend>
            <div className="grid grid-cols-3 gap-2">
              {(["h", "min", "sec"] as const).map((part) => (
                <label key={part} className="flex items-center gap-1.5 text-sm text-gray-600">
                  <Input
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={2}
                    value={time[part]}
                    aria-invalid={!!error}
                    aria-describedby={error ? "goal-error" : undefined}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => setTime(part, e.target.value)}
                    className="h-11 px-1 text-center font-display text-lg tabular-nums text-gray-900 md:text-lg"
                  />
                  <span className="w-7 shrink-0">{part}</span>
                </label>
              ))}
            </div>
            {error && (
              <p id="goal-error" role="alert" className="mt-1.5 text-sm text-red-600">
                {error}
              </p>
            )}
          </fieldset>

          <SegmentedControl label="Show a time every" options={SPLIT_OPTIONS} value={split} onChange={setSplit} />
        </div>

        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="h-[280px] overflow-hidden rounded-xl bg-slate-100 lg:h-[460px]">
            <ViewBoundary fallback={<BandFlat band={band} />}>
              <Suspense fallback={null}>
                <WristView band={band} turn={turn} onTurn={setTurn} />
              </Suspense>
            </ViewBoundary>
          </div>
          <div className="mt-3 flex items-center gap-4">
            <span className="shrink-0 text-sm font-medium">Turn wrist</span>
            <Slider thumbLabel="Turn wrist" min={-180} max={180} step={5} value={[turn]} onValueChange={([v]) => setTurn(v)} className="h-8" />
          </div>
        </div>

        <div className="min-w-0 space-y-5">
          <div>
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium">Wrist size</span>
              <span data-testid="wrist-size" className="font-display text-lg font-semibold tabular-nums">
                {cm(wristMm)} ({inches(wristMm)})
              </span>
            </div>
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
            <details className="text-sm text-gray-600">
              <summary className="flex min-h-8 cursor-pointer list-none items-center gap-1.5 [&::-webkit-details-marker]:hidden">
                <Info className="h-4 w-4" aria-hidden="true" />
                How to measure
              </summary>
              Wrap a string around your wrist where you wear a watch. Then measure the string.
            </details>
          </div>

          <div>
            <Button onClick={download} disabled={!!error} className="h-12 w-full text-base">
              Download PDF
            </Button>
            <p data-testid="band-size" className="mt-2 text-sm text-gray-600">
              Prints at {cm(band.lengthMm)} × {cm(band.widthMm)}, with {cm(band.lengthMm - band.loopMm)} to overlap.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
