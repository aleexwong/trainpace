import { ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PickerProps<T extends string | number> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

/**
 * An invisible <select> over its parent, so the whole area opens the phone's
 * own picker. The parent draws the value and must be `relative`.
 */
function SelectOverlay<T extends string | number>({ label, value, options, onChange, className }: PickerProps<T> & { className?: string }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(options[e.target.selectedIndex].value)}
      className={cn("absolute inset-0 h-full w-full cursor-pointer appearance-none text-base opacity-0", className)}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

const ROW = "relative flex h-12 items-center justify-between gap-3 px-4 text-base";
const FOCUS = "has-[select:focus-visible]:rounded-lg has-[select:focus-visible]:ring-2 has-[select:focus-visible]:ring-ring";

/** One settings row. A tap anywhere on it opens the picker. */
export function PickerRow<T extends string | number>(props: PickerProps<T>) {
  return (
    <div className={cn(ROW, FOCUS)}>
      <span aria-hidden="true">{props.label}</span>
      <span aria-hidden="true" className="flex items-center gap-2 font-medium text-emerald-700">
        {props.options.find((o) => o.value === props.value)?.label}
        <ChevronsUpDown className="h-4 w-4 text-gray-400" />
      </span>
      <SelectOverlay {...props} />
    </div>
  );
}

interface TimeRowProps {
  label: string;
  hours: PickerProps<number>;
  minutes: PickerProps<number>;
  seconds: PickerProps<number>;
}

/** A time in three parts. Each part is its own button and picker. */
export function TimeRow({ label, hours, minutes, seconds }: TimeRowProps) {
  const parts = [
    { ...hours, text: String(hours.value) },
    { ...minutes, text: String(minutes.value).padStart(2, "0") },
    { ...seconds, text: String(seconds.value).padStart(2, "0") },
  ];
  return (
    <div className={cn(ROW, "pr-2")}>
      <span aria-hidden="true">{label}</span>
      <span className="flex items-center font-display font-medium tabular-nums text-emerald-700">
        {parts.map(({ text, ...picker }, i) => (
          <span key={picker.label} className="flex items-center">
            {i > 0 && (
              <span aria-hidden="true" className="w-2.5 text-center">
                :
              </span>
            )}
            <span className={cn("relative flex h-9 w-12 items-center justify-center rounded-lg bg-white", FOCUS)}>
              <span aria-hidden="true">{text}</span>
              {/* Taller than it looks: 44 px to tap. */}
              <SelectOverlay {...picker} className="-inset-y-1 h-11" />
            </span>
          </span>
        ))}
      </span>
    </div>
  );
}
