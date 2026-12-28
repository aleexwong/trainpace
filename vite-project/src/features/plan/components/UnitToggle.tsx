import { savePreferredUnit, usePreferredUnit } from "@/lib/distanceUnit";
import { cn } from "@/lib/utils";

export function UnitToggle() {
  const unit = usePreferredUnit();
  return (
    <div role="group" aria-label="Distance unit" className="flex flex-shrink-0 rounded-full bg-slate-100 p-1">
      {(["km", "mi"] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={unit === option}
          onClick={() => savePreferredUnit(option)}
          className={cn(
            "w-11 rounded-full px-0 py-1 text-sm font-semibold transition-colors",
            unit === option ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
