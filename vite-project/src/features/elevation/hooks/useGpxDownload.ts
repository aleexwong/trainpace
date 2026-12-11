/**
 * GPX Download Hook
 * Finds the best copy of a route's GPX and saves it to the runner's device.
 */

import { useCallback, useState } from "react";
import { getDownloadURL, ref } from "firebase/storage";
import { storage } from "@/lib/firebase";
import {
  gpxFilename,
  resolveGpxForDownload,
  type ExportPoint,
} from "../gpxExport";

interface UseGpxDownloadParams {
  gpxText: string | null;
  content?: string | null;
  storageRef?: string | null;
  fileUrl?: string | null;
  displayPoints?: ExportPoint[] | null;
  name: string | null;
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

function saveBlob(text: string, filename: string) {
  const blob = new Blob([text], { type: "application/gpx+xml" });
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
      saveBlob(resolved.text, gpxFilename(name));
    } catch (err) {
      setError((err as Error)?.message ?? "Download failed");
    } finally {
      setDownloading(false);
    }
  }, [gpxText, content, storageRef, fileUrl, displayPoints, name]);

  return { download, downloading, error, simplified };
}
