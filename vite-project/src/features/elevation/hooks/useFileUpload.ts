/**
 * File Upload Hook
 * Handles fresh GPX file uploads
 */

import { useState, useCallback, useRef } from "react";
import type { GPXAnalysisResponse, AnalysisSettings, ProfilePoint } from "../types";

export interface UploadedFileData {
  gpxText: string;
  filename: string;
  fileUrl: string | null;
  docId: string | null;
  displayPoints?: Array<{ lat: number; lng: number; ele?: number }>;
  displayUrl?: string | null;
}

interface UseFileUploadParams {
  analysisSettings: AnalysisSettings;
  performAnalysis: (
    gpxText: string,
    settings: AnalysisSettings,
    filename: string,
    routeId?: string
  ) => Promise<GPXAnalysisResponse>;
  onSuccess?: (
    data: GPXAnalysisResponse,
    fileData: UploadedFileData
  ) => void;
}

interface UseFileUploadReturn {
  handleFileParsed: (
    gpxText: string,
    filename: string,
    fileUrl: string | null,
    docId: string | null,
    displayPoints?: Array<{ lat: number; lng: number; ele?: number }>,
    displayUrl?: string | null
  ) => Promise<void>;
  uploadState: {
    loading: boolean;
    error: string | null;
    filename: string | null;
    points: ProfilePoint[];
    analysisData: GPXAnalysisResponse | null;
    uploadedRoutePoints: Array<{ lat: number; lng: number; ele?: number }>;
    originalGpxText: string | null;
  };
  resetUploadState: () => void;
}

export function useFileUpload({
  analysisSettings,
  performAnalysis,
  onSuccess,
}: UseFileUploadParams): UseFileUploadReturn {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filename, setFilename] = useState<string | null>(null);
  const [points, setPoints] = useState<ProfilePoint[]>([]);
  const [analysisData, setAnalysisData] = useState<GPXAnalysisResponse | null>(
    null
  );
  const [uploadedRoutePoints, setUploadedRoutePoints] = useState<
    Array<{ lat: number; lng: number; ele?: number }>
  >([]);
  const [originalGpxText, setOriginalGpxText] = useState<string | null>(null);

  // Goes up with each upload and reset, so a late reply for an earlier file
  // cannot replace what is on screen.
  const latestUpload = useRef(0);

  const handleFileParsed = useCallback(
    async (
      gpxText: string,
      filename: string,
      fileUrl: string | null,
      docId: string | null,
      displayPoints?: Array<{ lat: number; lng: number; ele?: number }>,
      displayUrl?: string | null
    ) => {
      const uploadId = ++latestUpload.current;
      setLoading(true);
      setError(null);
      setFilename(filename);
      console.log(`File parsed: ${fileUrl}`);
      console.log(`New docId from upload: ${docId}`);

      if (displayPoints && displayPoints.length > 0) {
        setUploadedRoutePoints(displayPoints);
      }

      setOriginalGpxText(gpxText);

      // Update URL immediately after upload to enable sharing. Prefer the
      // pretty /elevationfinder/{slug}-{shortId} path; fall back to the raw
      // doc id only if the uploader didn't provide one.
      const shareablePath =
        displayUrl || (docId ? `/elevationfinder/${docId}` : null);
      if (shareablePath) {
        window.history.replaceState(null, "", shareablePath);
      }

      try {
        // For fresh uploads, always analyze
        const analysis = await performAnalysis(
          gpxText,
          analysisSettings,
          filename,
          docId || undefined
        );

        if (uploadId !== latestUpload.current) return;

        setPoints(analysis.profile || []);
        setAnalysisData(analysis);

        // Call success callback if provided
        if (onSuccess) {
          onSuccess(analysis, {
            gpxText,
            filename,
            fileUrl,
            docId,
            displayPoints,
            displayUrl,
          });
        }
      } catch (err) {
        if (uploadId !== latestUpload.current) return;
        setError((err as Error)?.message ?? "Upload failed");
        console.error("GPX Analysis Error:", err);
      } finally {
        if (uploadId === latestUpload.current) setLoading(false);
      }
    },
    [analysisSettings, performAnalysis, onSuccess]
  );

  const resetUploadState = useCallback(() => {
    latestUpload.current++;
    setLoading(false);
    setError(null);
    setFilename(null);
    setPoints([]);
    setAnalysisData(null);
    setUploadedRoutePoints([]);
    setOriginalGpxText(null);
  }, []);

  return {
    handleFileParsed,
    uploadState: {
      loading,
      error,
      filename,
      points,
      analysisData,
      uploadedRoutePoints,
      originalGpxText,
    },
    resetUploadState,
  };
}
