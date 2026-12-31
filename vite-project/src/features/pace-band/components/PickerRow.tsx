import type { ReactNode } from "react";
import { ChevronsUpDown } from "lucide-react";

/** One settings row: name on the left, native pickers on the right. */
export function PickerRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex h-12 items-center justify-between gap-3 pl-4 pr-2">
      <span className="shrink-0 text-base">{label}</span>
      <div className="flex min-w-0 flex-1 justify-end">{children}</div>
    </div>
  );
}

interface PickerProps<T extends string | number> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  /** Fill the free width, so most of the row opens the picker. */
  wide?: boolean;
}

/** A real <select>, so phones open their own picker. */
export function Picker<T extends string | number>({ label, value, options, onChange, wide }: PickerProps<T>) {
  return (
    <span className={`relative ${wide ? "flex-1" : ""}`}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(options[e.target.selectedIndex].value)}
        className="h-11 w-full cursor-pointer appearance-none rounded-lg bg-transparent pl-2 pr-7 text-right text-base font-medium text-emerald-700 [text-align-last:right] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronsUpDown aria-hidden="true" className="pointer-events-none absolute right-2 top-3.5 h-4 w-4 text-gray-400" />
    </span>
  );
}
