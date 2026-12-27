import { useEffect, useRef, useState } from "react";
import type { TrainingPlan } from "../types";
import { PlanCalendarGrid } from "./PlanCalendarGrid";
import { WeekCard } from "./WeekCard";
import type { PlanProgress } from "../hooks/usePlanProgress";
import type { PlanEditor } from "../hooks/usePlanEditor";
import { getPreferredUnit } from "@/lib/distanceUnit";
import { exportPlanAsIcal } from "../utils/exportIcal";
import { currentWeekNumber } from "../utils/planSchedule";

interface Props {
  plan: TrainingPlan;
  onSave?: () => void;
  saving?: boolean;
  savedId?: string | null;
  /** Omit for exact current read-only rendering (dashboard back-compat). */
  progress?: PlanProgress;
  /** Omit for a read-only calendar; present = workouts drag-reschedule. */
  editor?: PlanEditor;
  /**
   * Whether this calendar is the currently-visible segment. When it first
   * turns true, the current week's row is scrolled into view — once per
   * mount, not on every toggle back to this segment.
   */
  isActive?: boolean;
}

export function PlanCalendar({ plan, onSave, saving, savedId, progress, editor, isActive }: Props) {
  const currentWeekNum = currentWeekNumber(plan);
  const [exported, setExported] = useState(false);
  // Phones get a week-by-week list by default: the seven-column grid truncates
  // workout names and distances at 390 px. The grid stays one tap away.
  const [phoneGrid, setPhoneGrid] = useState(false);
  const currentWeekRef = useRef<HTMLDivElement>(null);
  const hasScrolledRef = useRef(false);

  useEffect(() => {
    if (!isActive || hasScrolledRef.current || currentWeekNum === null) return;
    hasScrolledRef.current = true;
    const node = currentWeekRef.current;
    if (!node) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Wait a tick so layout (e.g. the segment just becoming visible) settles first.
    requestAnimationFrame(() => {
      node.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
    });
  }, [isActive, currentWeekNum]);

  function handleExport() {
    exportPlanAsIcal(plan, getPreferredUnit());
    setExported(true);
    setTimeout(() => setExported(false), 3000);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h3 className="text-lg font-bold text-slate-900">
          {plan.totalWeeks}-Week Schedule
        </h3>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleExport}
            className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold px-4 py-2 text-sm transition-colors shadow-sm flex items-center gap-1.5"
            title="Export to Google Calendar / Apple Calendar"
          >
            {exported ? (
              <>✓ Downloaded</>
            ) : (
              <>📅 Export to Calendar</>
            )}
          </button>
          {onSave && !savedId && (
            <button
              onClick={onSave}
              disabled={saving}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold px-5 py-2.5 text-sm transition-colors shadow-sm"
            >
              {saving ? "Saving…" : "Save to Dashboard"}
            </button>
          )}
          {savedId && (
            <span className="text-sm text-emerald-600 font-semibold">
              ✓ Saved to your dashboard
            </span>
          )}
        </div>
      </div>

      {currentWeekNum !== null && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm text-emerald-800 font-medium">
          📍 You are on <strong>Week {currentWeekNum}</strong> —{" "}
          {plan.weeks.find((w) => w.weekNumber === currentWeekNum)?.phase}
        </div>
      )}

      {editor && (
        <p className={`text-xs text-slate-400 px-1 ${phoneGrid ? "" : "hidden sm:block"}`}>
          Life happens — drag a workout onto another day to reschedule it. Drop
          on an occupied day to swap the two. On touch, press and hold to pick
          one up.
        </p>
      )}

      <div className="sm:hidden flex justify-end">
        <button
          type="button"
          onClick={() => setPhoneGrid((v) => !v)}
          className="text-sm font-semibold text-emerald-700 hover:underline"
        >
          {phoneGrid ? "Show as list" : "Show as calendar"}
        </button>
      </div>

      {!phoneGrid && (
        <div className="sm:hidden space-y-3">
          {plan.weeks.map((week) => (
            <WeekCard
              key={week.weekNumber}
              week={week}
              isCurrent={week.weekNumber === currentWeekNum}
              defaultOpen={week.weekNumber === (currentWeekNum ?? 1)}
              idSuffix="-agenda"
              progress={
                progress && {
                  isComplete: (day) => progress.isComplete(week.weekNumber, day),
                  onToggle: (day) => progress.toggle(week.weekNumber, day),
                  pending: (day) => progress.isPending(week.weekNumber, day),
                }
              }
            />
          ))}
        </div>
      )}

      {/* Seven columns don't fit a phone: scroll sideways instead of clipping. */}
      <div className={phoneGrid ? "overflow-x-auto sm:overflow-visible -mx-1 px-1" : "hidden sm:block"}>
        <div className={phoneGrid ? "min-w-[640px] sm:min-w-0" : undefined}>
          <PlanCalendarGrid
            plan={plan}
            currentWeekNum={currentWeekNum}
            progress={progress}
            editor={editor}
            currentWeekRef={currentWeekRef}
          />
        </div>
      </div>
    </div>
  );
}
