/**
 * GPX Download Hook
 * Finds the best copy of a route's GPX and saves it to the runner's device,
 * as GPX or as a Garmin FIT course, with any gel stops added on the course.
 */

import { useCallback, useState } from "react";
import { getDownloadURL, ref } from "firebase/storage";
import { storage } from "@/lib/firebase";
import { parseGpxTrackPoints } from "@/lib/gpxMetaData";
import {
  addWaypointsToGpx,
  gpxFilename,
  resolveGpxForDownload,
  type ExportPoint,
} from "../gpxExport";
import { buildCourse, placeGelStops, type GelStop } from "../gelPlan";
import { buildFitCourse, fitFilename } from "../fitCourse";

export type DownloadFormat = "gpx" | "fit";

interface UseGpxDownloadParams {
  gpxText: string | null;
  content?: string | null;
  storageRef?: string | null;
  fileUrl?: string | null;
  displayPoints?: ExportPoint[] | null;
  name: string | null;
  format?: DownloadFormat;
  /** Gel stops to add to the file (empty for none). */
  gelStops?: GelStop[];
  /** Length of the course the stops were planned on (km). */
  planTotalKm?: number;
  /** Pace for the FIT file's timestamps (min per km). */
  paceMinPerKm?: number | null;
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

function saveBlob(data: string | Uint8Array, filename: string, type: string) {
  const blob = new Blob([data as BlobPart], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Give the browser a moment to start the download before freeing the blob.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function useGpxDownload({
  gpxText,
  content,
  storageRef,
  fileUrl,
  displayPoints,
  name,
  format = "gpx",
  gelStops,
  planTotalKm,
  paceMinPerKm,
}: UseGpxDownloadParams) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [simplified, setSimplified] = useState(false);

  const download = useCallback(async () => {
    setDownloading(true);
    setError(null);
    try {
      const loadFromStorage =
        storageRef || fileUrl
          ? async () => {
              const url = storageRef
                ? await getDownloadURL(ref(storage, storageRef))
                : (fileUrl as string);
              return fetchText(url);
            }
          : null;

      const resolved = await resolveGpxForDownload({
        gpxText,
        content,
        loadFromStorage,
        displayPoints,
        name,
      });
      setSimplified(resolved.simplified);

      const stops = gelStops ?? [];
      if (format === "gpx" && stops.length === 0) {
        saveBlob(resolved.text, gpxFilename(name), "application/gpx+xml");
        return;
      }

      // Read the file's own points so stops sit exactly on its line.
      let course = buildCourse(parseGpxTrackPoints(resolved.text));
      if (course.points.length < 2) course = buildCourse(displayPoints ?? []);
      const placed = placeGelStops(course, stops, planTotalKm);

      if (format === "fit") {
        const bytes = buildFitCourse(course, placed, {
          name: name || "TrainPace route",
          paceMinPerKm: paceMinPerKm && paceMinPerKm > 0 ? paceMinPerKm : 6,
        });
        saveBlob(bytes, fitFilename(gpxFilename(name)), "application/vnd.ant.fit");
        return;
      }

      const withGels = addWaypointsToGpx(
        resolved.text,
        placed.map((s) => ({
          lat: s.lat,
          lng: s.lng,
          ele: s.ele,
          name: s.name,
          desc: `Take a gel (${s.km.toFixed(1)} km)`,
          type: "energy_gel",
        }))
      );
      saveBlob(withGels, gpxFilename(name), "application/gpx+xml");
    } catch (err) {
      setError((err as Error)?.message ?? "Download failed");
    } finally {
      setDownloading(false);
    }
  }, [
    gpxText,
    content,
    storageRef,
    fileUrl,
    displayPoints,
    name,
    format,
    gelStops,
    planTotalKm,
    paceMinPerKm,
  ]);

  return { download, downloading, error, simplified };
}
