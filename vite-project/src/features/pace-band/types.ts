export type RaceId = "marathon" | "half" | "10k";

/** Which splits are printed: every mile, every km, or every 5 km. */
export type SplitId = "mi" | "km" | "5km";

export interface Split {
  label: string;
  seconds: number;
  /** Shaded row, so the runner can find every fifth split quickly. */
  shaded: boolean;
}

/** Drawing instructions in millimetres. Origin is the band's top-left corner. */
export type Shape =
  | { kind: "rect"; x: number; y: number; w: number; h: number; gray: number }
  | {
      kind: "text";
      /** Left edge of the text. */
      x: number;
      /** Baseline. */
      y: number;
      size: number;
      gray: number;
      text: string;
    };

/**
 * One finished band. The 3D view, the flat preview and the PDF all draw this,
 * so what is on screen is what comes out of the printer.
 */
export interface Band {
  widthMm: number;
  /** Full cut length: the loop around the wrist plus the overlap. */
  lengthMm: number;
  loopMm: number;
  wristMm: number;
  shapes: Shape[];
}
