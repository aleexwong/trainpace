/**
 * useGpxDownload
 * Gives the runner a GPX file of the route they are viewing, so they can
 * import it into their watch app (Garmin Connect, COROS, Suunto, ...).
 *
 * Source order: GPX text already in memory → the saved doc's inline content →
 * Firebase Storage → stored file URL → a GPX rebuilt from the display points.
 */
import { useCallback, useState } from "react";
import ReactGA from "react-ga4";
import { getDownloadURL, ref } from "firebase/storage";
import { storage } from "@/lib/firebase";
import type { OptimizedRouteMetadata } from "../types";
import {
  buildGpxFromPoints,
  gpxFilename,
  looksLikeGpx,
  type ExportPoint,
} from "../gpxExport";
import {
  trackGpxDownloadFailed,
  trackGpxDownloaded,
  type GpxSource,
  type RouteKind,
} from "../watchAnalytics";

interface UseGpxDownloadOptions {
  originalGpxText: string | null;
  routeMetadata: OptimizedRouteMetadata | null;
  fallbackPoints: ExportPoint[];
  routeName: string;
  routeKind: RouteKind;
}

async function fetchText(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

async function resolveGpxText({
  originalGpxText,
  routeMetadata,
}: Pick<UseGpxDownloadOptions, "originalGpxText" | "routeMetadata">): Promise<
  string | null
> {
  if (looksLikeGpx(originalGpxText)) return originalGpxText;
  if (!routeMetadata) return null;
  if (looksLikeGpx(routeMetadata.content)) return routeMetadata.content;

  if (routeMetadata.storageRef) {
    try {
      const url = await getDownloadURL(ref(storage, routeMetadata.storageRef));
      const text = await fetchText(url);
      if (looksLikeGpx(text)) return text;
    } catch {
      // Fall through to the next source.
    }
  }

  if (routeMetadata.fileUrl) {
    const text = await fetchText(routeMetadata.fileUrl);
    if (looksLikeGpx(text)) return text;
  }

  return null;
}

function saveFile(text: string, filename: string) {
  const blob = new Blob([text], { type: "application/gpx+xml" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Give the browser a moment to start the download before revoking.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function useGpxDownload({
  originalGpxText,
  routeMetadata,
  fallbackPoints,
  routeName,
  routeKind,
}: UseGpxDownloadOptions) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canDownload =
    looksLikeGpx(originalGpxText) ||
    !!routeMetadata ||
    fallbackPoints.length > 1;

  const download = useCallback(
    async (brand = "none") => {
      setDownloading(true);
      setError(null);
      try {
        let text = await resolveGpxText({ originalGpxText, routeMetadata });
        let source: GpxSource = "original";
        if (!text && fallbackPoints.length > 1) {
          text = buildGpxFromPoints(routeName, fallbackPoints);
          source = "rebuilt";
        }
        if (!text) {
          setError("We could not find a GPX file for this route.");
          trackGpxDownloadFailed({ brand, reason: "no_source", routeKind });
          return false;
        }
        saveFile(text, gpxFilename(routeMetadata?.filename || routeName));
        ReactGA.event({
          category: "Elevation Finder",
          action: "Downloaded GPX",
          label: `${brand} - ${source}`,
        });
        trackGpxDownloaded({ brand, source, routeKind });
        return true;
      } catch {
        setError("The download failed. Please try again.");
        trackGpxDownloadFailed({ brand, reason: "error", routeKind });
        return false;
      } finally {
        setDownloading(false);
      }
    },
    [originalGpxText, routeMetadata, fallbackPoints, routeName, routeKind]
  );

  return { download, downloading, error, canDownload };
}
