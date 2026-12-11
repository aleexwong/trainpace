/**
 * GPX export helpers for "Send to Watch".
 *
 * The preferred download is the runner's original GPX file, byte for byte.
 * When that is not available (a cached shared route whose file cannot be
 * fetched), we rebuild a minimal GPX track from the route's display points so
 * the runner still gets a file their watch app can import.
 */

export interface ExportPoint {
  lat: number;
  lng: number;
  ele?: number;
}

/** Turn a route name into a safe `.gpx` file name. */
export function gpxFilename(name: string | null | undefined): string {
  const base = (name ?? "")
    .replace(/\.gpx$/i, "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 80);
  return `${base || "trainpace-route"}.gpx`;
}

/** Cheap check that a string is a GPX document and not an error page. */
export function looksLikeGpx(text: string | null | undefined): text is string {
  if (!text || text.length < 20) return false;
  return /<gpx[\s>]/i.test(text.slice(0, 2000));
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Build a GPX 1.1 track from route points. Points without finite coordinates
 * are skipped; elevation is written only when it is a finite number.
 */
export function buildGpxFromPoints(name: string, points: ExportPoint[]): string {
  const safeName = escapeXml(name.trim() || "TrainPace route");
  const trkpts = points
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng))
    .map((p) => {
      const ele = Number.isFinite(p.ele)
        ? `<ele>${(p.ele as number).toFixed(1)}</ele>`
        : "";
      return `      <trkpt lat="${p.lat.toFixed(6)}" lon="${p.lng.toFixed(6)}">${ele}</trkpt>`;
    })
    .join("\n");

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<gpx version="1.1" creator="TrainPace" xmlns="http://www.topografix.com/GPX/1/1">`,
    `  <metadata><name>${safeName}</name></metadata>`,
    `  <trk>`,
    `    <name>${safeName}</name>`,
    `    <trkseg>`,
    trkpts,
    `    </trkseg>`,
    `  </trk>`,
    `</gpx>`,
    ``,
  ].join("\n");
}
