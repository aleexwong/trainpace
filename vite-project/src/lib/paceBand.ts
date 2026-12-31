import type { DistanceUnitPreference } from "@/lib/distanceUnit";
import type { Split } from "@/lib/splits";
import { formatTime } from "@/features/vdot-calculator/vdot-math";

const BAND_ID = "pace-band";

// The band is printed from the page itself, not a popup or an iframe: popups
// get blocked, and iOS Safari prints the parent page instead of an iframe.
const BAND_CSS = `
@media screen { #${BAND_ID} { display: none; } }
@media print {
  @page { margin: 10mm; }
  body { display: block; min-height: 0; background: #fff; }
  body > *:not(#${BAND_ID}) { display: none !important; }
  #${BAND_ID} {
    box-sizing: border-box;
    width: 42mm;
    padding: 2mm 3mm;
    border: 1px dashed #000;
    color: #000;
    font: 9pt/5mm "Space Grotesk", system-ui, sans-serif;
    font-variant-numeric: tabular-nums;
    text-align: left;
  }
  #${BAND_ID} header { font-weight: 700; margin-bottom: 1mm; }
  #${BAND_ID} table { width: 100%; border-collapse: collapse; }
  #${BAND_ID} th { text-align: left; font-weight: 700; }
  #${BAND_ID} td, #${BAND_ID} th { padding: 0; }
  #${BAND_ID} :is(td, th):last-child { text-align: right; }
  #${BAND_ID} tbody tr:nth-child(5n), #${BAND_ID} tbody tr:last-child { font-weight: 700; }
  #${BAND_ID} tr { break-inside: avoid; }
}`;

interface PaceBand {
  /** Race name or distance, e.g. "Boston Marathon" or "42.2 km". */
  race: string;
  unit: DistanceUnitPreference;
  splits: Split[];
}

function element(tag: string, ...children: (string | Node)[]) {
  const node = document.createElement(tag);
  node.append(...children);
  return node;
}

/** Opens the print dialog with a strip of split times to cut out and wear. */
export function printPaceBand({ race, unit, splits }: PaceBand) {
  document.getElementById(BAND_ID)?.remove();

  const band = element(
    "div",
    element("style", BAND_CSS),
    element("header", race),
    element(
      "table",
      element("thead", element("tr", element("th", unit), element("th", "Time"))),
      element(
        "tbody",
        ...splits.map((split) =>
          element("tr", element("td", split.label), element("td", formatTime(split.elapsedSeconds)))
        )
      )
    )
  );
  band.id = BAND_ID;
  document.body.append(band);

  window.addEventListener("afterprint", () => band.remove(), { once: true });
  window.print();
}
