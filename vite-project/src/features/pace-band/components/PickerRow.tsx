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
}

/** A real <select>, so phones open their own picker. */
export function Picker<T extends string | number>({ label, value, options, onChange }: PickerProps<T>) {
  return (
    <span className="relative flex-1">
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

type PartProps = PickerProps<number> & { text: string; className: string };

/** The text is drawn by us; the invisible <select> on top opens the picker. */
function TimePart({ label, value, options, onChange, text, className }: PartProps) {
  return (
    <span className={`relative flex h-11 items-center ${className}`}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="peer absolute inset-y-0 -left-1.5 h-full w-[calc(100%+0.75rem)] cursor-pointer appearance-none text-base opacity-0"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <span
        aria-hidden="true"
        className="pointer-events-none rounded text-base font-medium text-emerald-700 peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
      >
        {text}
      </span>
    </span>
  );
}

const Colon = () => (
  <span aria-hidden="true" className="flex h-11 items-center text-base font-medium text-emerald-700">
    :
  </span>
);

interface TimePickerProps {
  hours: PickerProps<number>;
  minutes: PickerProps<number>;
  seconds: PickerProps<number>;
}

/** Reads as one time, like 3:30:00. Each part opens its own picker. */
export function TimePicker({ hours, minutes, seconds }: TimePickerProps) {
  const twoDigits = (n: number) => String(n).padStart(2, "0");
  return (
    <span className="relative flex flex-1">
      <TimePart {...hours} text={String(hours.value)} className="flex-1 justify-end" />
      <Colon />
      <TimePart {...minutes} text={twoDigits(minutes.value)} className="" />
      <Colon />
      <TimePart {...seconds} text={twoDigits(seconds.value)} className="pr-7" />
      <ChevronsUpDown aria-hidden="true" className="pointer-events-none absolute right-2 top-3.5 h-4 w-4 text-gray-400" />
    </span>
  );
}
