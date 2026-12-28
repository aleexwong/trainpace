import { useState } from "react";
import dayjs from "dayjs";
import { Trash2, ChevronDown, ChevronUp, Calendar, Flag, Download } from "lucide-react";
import type { TrainingPlan } from "../../plan/types";
import { phaseColor, weeksUntilRace } from "../../plan/plan-math";
import { exportPlanAsIcal } from "../../plan/utils/exportIcal";
import { displayPlanPaces } from "../../plan/utils/planUnits";
import { UnitToggle } from "../../plan/components/UnitToggle";
import { usePreferredUnit } from "@/lib/distanceUnit";
import { WeekCard } from "../../plan/components/WeekCard";
import { usePlanProgress } from "../../plan/hooks/usePlanProgress";

interface Props {
  plan: TrainingPlan;
  onDelete: (id: string) => void;
  userId?: string;
}

export function TrainingPlanCard({ plan, onDelete, userId }: Props) {
  const unit = usePreferredUnit();
  const [expanded, setExpanded] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const progress = usePlanProgress({ plan, planId: plan.id, userId });

  const raceDate = plan.raceDate
    ? dayjs(plan.raceDate).format("MMM D, YYYY")
    : "—";

  const weeksRemaining = (() => {
    if (!plan.raceDate) return null;
    const weeks = weeksUntilRace(plan.raceDate);
    return weeks > 0 ? weeks : null;
  })();

  const phaseSummary = plan.weeks.reduce<Record<string, number>>((acc, w) => {
    acc[w.phase] = (acc[w.phase] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-4 p-5">
        {/* Icon */}
        <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center">
          <Flag className="w-5 h-5 text-emerald-600" />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-slate-900 truncate">{plan.name}</div>
          <div className="flex items-center gap-4 mt-0.5 text-sm text-slate-500">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {raceDate}
            </span>
            <span>{plan.totalWeeks} weeks</span>
            {weeksRemaining !== null && (
              <span className="text-emerald-600 font-medium">{weeksRemaining}w to go</span>
            )}
            {progress.planProgress.totalCount > 0 && (
              <span className="font-medium tabular-nums">
                {progress.planProgress.completedCount}/{progress.planProgress.totalCount} runs
              </span>
            )}
          </div>
          {progress.planProgress.totalCount > 0 && (
            <div className="mt-2 h-1 max-w-xs rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${progress.planProgress.pct}%` }}
              />
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {confirming ? (
            <>
              <button
                onClick={() => { onDelete(plan.id!); setConfirming(false); }}
                className="text-xs font-semibold text-red-600 hover:text-red-700 px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 transition-colors"
              >
                Confirm delete
              </button>
              <button
                onClick={() => setConfirming(false)}
                className="text-xs text-slate-500 hover:text-slate-700 px-2 py-1.5"
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => exportPlanAsIcal(plan, unit)}
                className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                title="Export to Calendar (.ics)"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                onClick={() => setConfirming(true)}
                className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
          <button
            onClick={() => setExpanded((o) => !o)}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-slate-100 p-5 space-y-4">
          {/* Phase bar */}
          <div>
            <div className="text-xs font-semibold text-slate-500 mb-2">
              Plan Structure
            </div>
            <div className="flex rounded-lg overflow-hidden h-6">
              {(Object.entries(phaseSummary) as [string, number][]).map(([phase, count]) => (
                <div
                  key={phase}
                  style={{
                    width: `${(count / plan.totalWeeks) * 100}%`,
                    backgroundColor: phaseColor(phase as Parameters<typeof phaseColor>[0]),
                  }}
                  title={`${phase}: ${count}w`}
                  className="flex items-center justify-center text-xs font-bold text-slate-700 overflow-hidden"
                >
                  {count >= 2 ? phase.split(" ")[0] : ""}
                </div>
              ))}
            </div>
          </div>

          {/* Paces */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <div className="text-xs font-semibold text-slate-500">
                Training Paces (min/{unit})
              </div>
              <UnitToggle />
            </div>
            <div className="flex flex-wrap gap-2">
              {(Object.entries(displayPlanPaces(plan.paces, unit)) as [string, string][]).map(([zone, pace]) => (
                <div key={zone} className="bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-1.5 text-center">
                  <div className="text-sm font-bold text-emerald-700 font-mono">{pace}</div>
                  <div className="text-xs text-slate-500 capitalize">{zone}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Full weekly schedule */}
          <div>
            <div className="text-xs font-semibold text-slate-500 mb-3">
              Weekly Schedule
            </div>
            <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
              {plan.weeks.map((week) => (
                <WeekCard
                  key={week.weekNumber}
                  week={week}
                  progress={{
                    isComplete: (day) => progress.isComplete(week.weekNumber, day),
                    onToggle: (day) => progress.toggle(week.weekNumber, day),
                    pending: (day) => progress.isPending(week.weekNumber, day),
                  }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1 border-t border-slate-100">
            <a
              href="/plan"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 hover:text-emerald-700 transition-colors"
            >
              Build a new plan →
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
