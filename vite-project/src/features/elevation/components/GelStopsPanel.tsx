/**
 * Gel Stops Panel
 * Lets the runner choose where to take gels on the course. The stops go into
 * the downloaded file as course points, so a Garmin watch can alert them.
 */

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { formatPace, gelStopName } from "../gelPlan";
import type { GelIntervalUnit, GelPlanState } from "../hooks/useGelPlan";

interface GelStopsPanelProps {
  plan: GelPlanState;
}

const CLIMB_SIZES = [20, 30, 50, 100];

function formatClock(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = Math.round(totalMin % 60);
  return h > 0 ? `${h} h ${String(m).padStart(2, "0")} min` : `${m} min`;
}

export function GelStopsPanel({ plan }: GelStopsPanelProps) {
  const [addKm, setAddKm] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const tooShort = plan.course.totalKm < 4;

  const onAdd = () => {
    const err = plan.addStop(Number(addKm.replace(",", ".")));
    setAddError(err);
    if (!err) setAddKm("");
  };

  return (
    <div
      className="rounded-lg border border-gray-200 bg-gray-50 p-3 space-y-3"
      data-testid="gel-stops-panel"
    >
      <label className="flex items-start gap-2 text-sm font-semibold text-gray-800">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 accent-emerald-600"
          checked={plan.enabled}
          disabled={tooShort}
          onChange={(e) => plan.setEnabled(e.target.checked)}
          data-testid="gel-stops-toggle"
        />
        <span>
          Add gel stops to the file
          <span className="block text-xs font-normal text-gray-600">
            Your watch alerts you as you get close to each stop.
          </span>
        </span>
      </label>
      {tooShort && (
        <p className="text-xs text-gray-500">
          This route is too short for gel stops.
        </p>
      )}

      {plan.enabled && (
        <div className="space-y-3 text-sm text-gray-700">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="gel-every">Take a gel every</label>
            <Input
              id="gel-every"
              inputMode="decimal"
              className="h-8 w-16"
              value={plan.every}
              onChange={(e) => plan.setEvery(e.target.value)}
              data-testid="gel-every"
            />
            <select
              aria-label="Unit"
              className="h-8 rounded-md border border-gray-300 bg-white px-2"
              value={plan.unit}
              onChange={(e) => plan.setUnit(e.target.value as GelIntervalUnit)}
              data-testid="gel-unit"
            >
              <option value="min">minutes</option>
              <option value="km">km</option>
            </select>
          </div>

          {plan.unit === "min" && (
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="gel-pace">at a pace of</label>
              <Input
                id="gel-pace"
                className={cn("h-8 w-20", !plan.pace && "border-red-500")}
                value={plan.paceText}
                onChange={(e) => plan.setPaceText(e.target.value)}
                aria-invalid={!plan.pace}
                data-testid="gel-pace"
              />
              <span>min/km</span>
              {!plan.pace && (
                <span className="text-xs text-red-600">Use the form 5:30</span>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="h-4 w-4 accent-emerald-600"
                checked={plan.beforeClimbs}
                onChange={(e) => plan.setBeforeClimbs(e.target.checked)}
                data-testid="gel-before-climbs"
              />
              Also 1 km before each climb of
            </label>
            <select
              aria-label="Smallest climb"
              className="h-8 rounded-md border border-gray-300 bg-white px-2"
              value={plan.minClimbGainM}
              onChange={(e) => plan.setMinClimbGainM(Number(e.target.value))}
              disabled={!plan.beforeClimbs}
            >
              {CLIMB_SIZES.map((m) => (
                <option key={m} value={m}>
                  {m} m or more
                </option>
              ))}
            </select>
          </div>
          {plan.beforeClimbs && (
            <p className="text-xs text-gray-500">
              {plan.climbs.length === 0
                ? "No climbs that big on this route."
                : `${plan.climbs.length} climb${plan.climbs.length === 1 ? "" : "s"} found on this route.`}
            </p>
          )}

          <div>
            <h4 className="font-semibold text-gray-800 mb-1">
              Your gel stops ({plan.stops.length})
            </h4>
            {plan.stops.length === 0 ? (
              <p className="text-xs text-gray-500">
                No stops yet. Change the settings or add one below.
              </p>
            ) : (
              <ul className="space-y-1" data-testid="gel-stop-list">
                {plan.stops.map((s, i) => (
                  <li
                    key={`${s.reason}-${s.km}`}
                    className="flex items-center justify-between rounded-md bg-white px-2 py-1 border border-gray-200"
                  >
                    <span>
                      <span className="font-medium">{gelStopName(i, s.reason)}</span>
                      {" · "}
                      <span className="font-display tabular-nums">{s.km.toFixed(1)} km</span>
                      {plan.pace && (
                        <span className="text-gray-500">
                          {" · about "}
                          {formatClock(s.km * plan.pace)}
                        </span>
                      )}
                      {s.reason === "climb" && (
                        <span className="text-gray-500">
                          {" · before a "}
                          {s.climbGainM} m climb
                        </span>
                      )}
                      {s.reason === "custom" && (
                        <span className="text-gray-500"> · added by you</span>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => plan.removeStop(s)}
                      className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-red-600"
                      aria-label={`Remove ${gelStopName(i, s.reason)} at ${s.km.toFixed(1)} km`}
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="gel-add-km">Add a stop at</label>
            <Input
              id="gel-add-km"
              inputMode="decimal"
              className="h-8 w-20"
              placeholder="km"
              value={addKm}
              onChange={(e) => setAddKm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  onAdd();
                }
              }}
              data-testid="gel-add-km"
            />
            <span>km</span>
            <Button type="button" size="sm" variant="outline" onClick={onAdd}>
              <Plus className="h-4 w-4 mr-1" aria-hidden="true" />
              Add
            </Button>
            {plan.hasEdits && (
              <button
                type="button"
                onClick={plan.resetEdits}
                className="text-xs text-emerald-700 hover:underline"
              >
                Undo my changes
              </button>
            )}
          </div>
          {addError && (
            <p role="alert" className="text-xs text-red-600">
              {addError}
            </p>
          )}
          {plan.pace && plan.unit === "min" && (
            <p className="text-xs text-gray-500">
              Times use an average pace of {formatPace(plan.pace)}/km. It
              starts from this route's time estimate, hills included.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
