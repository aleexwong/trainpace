import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { SAMPLE_ROUTE } from "@/features/elevation/sampleRoutes";
import {
  Upload,
  Activity,
  MapPin,
  AlertCircle,
  CheckCircle,
  FileX,
} from "lucide-react";
import { toast as showToast } from "../../hooks/use-toast";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import {
  setDoc,
  query,
  where,
  collection,
  getDocs,
  serverTimestamp,
  doc,
} from "firebase/firestore";
import { storage, db } from "../../lib/firebase";
import { useAuth } from "../../features/auth/AuthContext";
import { processGPXUpload, removeBadPoints } from "../../lib/gpxMetaData";
import {
  slugify,
  generateShortId,
  buildRouteSlugPath,
  buildRouteUrl,
} from "../../lib/routeSlug";

/**
 * A Firestore document holds 1 MiB in total, and the map points and links are
 * saved with the text. (The analysis is cached in the same document; when it
 * does not fit, the route still saves and is analyzed again on each view.)
 */
const MAX_CONTENT_BYTES = 900_000;

/**
 * The `content` field, or nothing for a large file (Firestore rejects
 * `undefined`). Large files are read back from Storage.
 */
const contentField = (content: string) =>
  new Blob([content]).size <= MAX_CONTENT_BYTES ? { content } : {};

interface GpxUploaderProps {
  onFileParsed: (
    gpxText: string,
    filename: string,
    fileUrl: string | null, // null for guests: analyzed but not saved
    docId: string | null,
    displayPoints?: Array<{ lat: number; lng: number; ele?: number }>,
    displayUrl?: string // Optional: URL for displaying the GPX file
  ) => void;
  maxFileSize?: number; // in MB
  maxUploadsPerDay?: number;
  maxUploadsPerHour?: number;
  allowedFileTypes?: string[];
}

interface DuplicateFile {
  filename: string;
  uploadedAt: import("firebase/firestore").Timestamp | null;
  fileUrl: string;
  content?: string; // Optional: content stored in Firestore
  storageRef?: string; // Storage reference path
  docId?: string; // Firestore document ID
  displayUrl?: string; // Pretty /elevationfinder/{slug}-{shortId} path
}

export default function GpxUploader({
  onFileParsed,
  maxFileSize = 10, // 10MB default
  maxUploadsPerDay = 15,
  maxUploadsPerHour = 10,
  allowedFileTypes = [".gpx"],
}: GpxUploaderProps) {
  const location = useLocation();
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  // Errors also stay inline under the dropzone: a toast in the corner is easy
  // to miss and gone before the runner reads the recovery step.
  const [uploadError, setUploadError] = useState<string | null>(null);
  const currentFileName = useRef<string | null>(null);
  const toast = (t: Parameters<typeof showToast>[0]) => {
    if (t.variant === "destructive") {
      const msg = [t.title, t.description].filter(Boolean).join(": ");
      setUploadError(currentFileName.current ? `${currentFileName.current} — ${msg}` : msg);
    }
    return showToast(t);
  };
  const [uploadProgress, setUploadProgress] = useState(0);
  const [duplicateFound, setDuplicateFound] = useState<DuplicateFile | null>(
    null
  );
  // Holds the already validated + hashed file while the duplicate warning is
  // shown, so "Upload Anyway" can resume without re-reading/re-hashing.
  const [pendingUpload, setPendingUpload] = useState<{
    file: File;
    content: string;
    fileHash: string;
  } | null>(null);
  const { user } = useAuth(); // Get current user

  // Rate limiting state
  const [uploadsToday, setUploadsToday] = useState(0);
  const [uploadsThisHour, setUploadsThisHour] = useState(0);
  const [rateLimitExceeded, setRateLimitExceeded] = useState(false);

  useEffect(() => {
    if (user) {
      checkRateLimits();
    }
    // checkRateLimits is defined inside the component but only reads `user` which is already in deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // A file dropped outside the box would replace the page with the file.
  useEffect(() => {
    const keepPage = (e: DragEvent) => {
      const target = e.target as Element | null;
      if (!target?.closest?.('input[type="file"]')) e.preventDefault();
    };
    window.addEventListener("dragover", keepPage);
    window.addEventListener("drop", keepPage);
    return () => {
      window.removeEventListener("dragover", keepPage);
      window.removeEventListener("drop", keepPage);
    };
  }, []);

  // Generate SHA-256 hash of file content
  const generateFileHash = async (content: string): Promise<string> => {
    const encoder = new TextEncoder();
    const data = encoder.encode(content);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  };

  // Check for duplicate files
  const checkForDuplicate = async (
    fileHash: string
  ): Promise<DuplicateFile | null> => {
    if (!user) return null;

    try {
      const duplicateQuery = query(
        collection(db, "gpx_uploads"),
        where("userId", "==", user.uid),
        where("fileHash", "==", fileHash),
        where("deleted", "==", false) // Exclude deleted files
      );

      const duplicateSnapshot = await getDocs(duplicateQuery);

      if (!duplicateSnapshot.empty) {
        const duplicateDoc = duplicateSnapshot.docs[0];
        const data = duplicateDoc.data();
        return {
          filename: data.filename,
          uploadedAt: data.uploadedAt,
          fileUrl: data.fileUrl,
          content: data.content, // Include content if stored
          storageRef: data.storageRef,
          docId: duplicateDoc.id, // Include document ID for reference
          displayUrl: data.displayUrl, // Pretty URL if the doc has one
        };
      }

      return null;
    } catch (error) {
      console.error("Error checking for duplicates:", error);
      return null;
    }
  };

  // Check rate limits for current user
  const checkRateLimits = async () => {
    if (!user) return;

    try {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

      // Check today's uploads
      const todayQuery = query(
        collection(db, "gpx_uploads"),
        where("userId", "==", user.uid),
        where("uploadedAt", ">=", today)
      );
      const todaySnapshot = await getDocs(todayQuery);
      setUploadsToday(todaySnapshot.size);

      // Check this hour's uploads
      const hourQuery = query(
        collection(db, "gpx_uploads"),
        where("userId", "==", user.uid),
        where("uploadedAt", ">=", oneHourAgo)
      );
      const hourSnapshot = await getDocs(hourQuery);
      setUploadsThisHour(hourSnapshot.size);

      // Set rate limit status
      setRateLimitExceeded(
        todaySnapshot.size >= maxUploadsPerDay ||
          hourSnapshot.size >= maxUploadsPerHour
      );
    } catch (error) {
      console.error("Error checking rate limits:", error);
    }
  };

  // Validate file before upload
  const validateFile = (file: File): string | null => {
    // Check file type
    const fileExtension = "." + file.name.split(".").pop()?.toLowerCase();
    if (!allowedFileTypes.includes(fileExtension)) {
      return `Invalid file type. Allowed types: ${allowedFileTypes.join(", ")}`;
    }

    // Check file size
    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > maxFileSize) {
      return `File too large. Maximum size: ${maxFileSize}MB`;
    }

    return null;
  };

  // Validate GPX content
  const validateGpxContent = (content: string): boolean => {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(content, "text/xml");

      // Check for parsing errors
      if (doc.querySelector("parsererror")) {
        return false;
      }

      // Check for GPX root element
      const gpxElement = doc.querySelector("gpx");
      if (!gpxElement) {
        return false;
      }

      // Reject files with disallowed elements (script injection, embeds).
      // Note: <link> and <style> are valid GPX 1.1 elements (AllTrails, Garmin,
      // Strava all emit <link>), and this content is parsed as XML data, never
      // rendered as HTML — so only the genuinely executable tags are blocked.
      if (doc.querySelector("script, object, embed, iframe")) {
        return false;
      }

      // Check for required GPX structure
      const hasTrack = doc.querySelector("trk");
      const hasRoute = doc.querySelector("rte");
      const hasWaypoint = doc.querySelector("wpt");

      return !!(hasTrack || hasRoute || hasWaypoint);
    } catch (_error) {
      return false;
    }
  };

  // Generate safe filename
  const generateSafeFilename = (originalName: string): string => {
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 8);
    const sanitized = originalName.replace(/[^a-zA-Z0-9.-]/g, "_");
    return `${user?.uid}_${timestamp}_${randomString}_${sanitized}`;
  };

  // 🚀 UPDATED: Upload file to Firebase Storage with optimized caching setup
  const uploadToFirebase = async (
    file: File,
    content: string,
    fileHash: string
  ): Promise<{
    fileUrl: string;
    displayPoints: Array<{ lat: number; lng: number; ele?: number }>;
    docId: string; // Return docId for immediate caching
    displayUrl: string; // Pretty /elevationfinder/{slug}-{shortId} path
  }> => {
    // Parse before anything is stored, so a file with no usable points never
    // leaves a file in Storage with no route document.
    const processed = processGPXUpload(content, file.name);

    const safeFilename = generateSafeFilename(file.name);
    const storageRef = ref(storage, `gpx_files/${safeFilename}`);

    let stored = false;
    try {
      // Upload file
      const snapshot = await uploadBytes(storageRef, file, {
        contentType: "application/gpx+xml",
        customMetadata: {
          originalName: file.name,
          uploadedBy: user?.uid || "anonymous",
          uploadedAt: new Date().toISOString(),
          fileHash,
        },
      });

      stored = true;

      const downloadURL = await getDownloadURL(snapshot.ref);

      // Human-readable shareable URL: /elevationfinder/{slug}-{shortId}.
      // The slug is derived from the filename (owner-editable later); the
      // shortId is the immutable resolution key so renaming never breaks links.
      // It is also the doc id: a link opens the route with a single get.
      const slug = slugify(file.name);
      const shortId = generateShortId();
      const docId = shortId;
      const docRef = doc(db, "gpx_uploads", docId);
      const slugPath = buildRouteSlugPath(slug, shortId);
      const displayUrl = buildRouteUrl(slugPath);

      const docData = {
        userId: user?.uid,
        filename: file.name,
        safeFilename,
        fileSize: file.size,
        fileUrl: downloadURL,
        storageRef: snapshot.ref.fullPath,
        fileHash,
        uploadedAt: serverTimestamp(),
        contentValidated: true,
        deleted: false,
        metadata: processed.metadata,
        displayPoints: processed.displayPoints,
        thumbnailPoints: processed.thumbnailPoints,
        docId,
        slug,
        shortId,
        displayUrl,

        // 🚀 NEW: Prepare for optimized caching (will be populated by API)
        staticRouteData: null, // Will be filled by first API call
        staticDataCached: null,
        staticDataSize: 0,
        ...contentField(content),
      };

      await setDoc(docRef, docData);

      console.log(`Route document created: ${docId}`);
      console.log(`File size: ${(file.size / 1024).toFixed(1)}KB`);
      console.log(`Ready for smart caching on first analysis`);

      return {
        fileUrl: downloadURL,
        displayPoints: processed.displayPoints,
        docId, // Return docId so ElevationPage can cache analysis immediately
        displayUrl, // Pretty URL so the address bar + share use the slug path
      };
    } catch (error) {
      console.error("Upload failed:", error);
      // No route document points at the file, so nothing could ever delete it.
      if (stored) await deleteObject(storageRef).catch(() => {});
      throw new Error("Upload failed. Please try again.");
    }
  };

  // Handle duplicate file action
  const handleDuplicateAction = (action: "upload" | "use" | "cancel") => {
    if (action === "use" && duplicateFound) {
      // Use the existing file
      toast({
        title: "Using Existing File",
        description: "Loading your previously uploaded GPX file.",
        variant: "default",
      });

      // Fetch the content from the existing file
      fetchExistingFileContent(duplicateFound.fileUrl);
    } else if (action === "upload" && pendingUpload) {
      // User chose to keep the duplicate — upload a fresh copy anyway.
      toast({
        title: "Uploading Duplicate",
        description: "Saving a new copy of this file.",
        variant: "default",
      });

      const { file, content, fileHash } = pendingUpload;
      proceedWithUpload(file, content, fileHash);
    }

    setDuplicateFound(null);
    setPendingUpload(null);
  };

  // Fetch existing file content using multiple fallback methods
  const fetchExistingFileContent = async (fileUrl: string) => {
    try {
      const filename = duplicateFound?.filename || "existing_file.gpx";

      // Method 1: Use content stored in Firestore (fastest)
      if (duplicateFound?.content) {
        console.log("Loading content from Firestore cache");
        onFileParsed(
          duplicateFound.content,
          filename,
          fileUrl,
          duplicateFound.docId || null,
          undefined,
          duplicateFound.displayUrl
        );
        return;
      }

      // Method 2: Get fresh download URL from storage reference
      if (duplicateFound?.storageRef) {
        console.log("Loading content from Firebase Storage");
        const fileRef = ref(storage, duplicateFound.storageRef);
        const freshUrl = await getDownloadURL(fileRef);

        const response = await fetch(freshUrl);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const content = await response.text();
        onFileParsed(
          content,
          filename,
          freshUrl,
          duplicateFound.docId || null,
          undefined,
          duplicateFound.displayUrl
        );
        return;
      }

      // Method 3: Direct fetch with original URL (fallback)
      console.log("Trying direct fetch with original URL");
      const response = await fetch(fileUrl);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const content = await response.text();
      const processed = processGPXUpload(content, filename);

      // Build a pretty shareable URL for the fallback document too.
      const slug = slugify(filename);
      const shortId = generateShortId();
      const slugPath = buildRouteSlugPath(slug, shortId);
      const displayUrl = buildRouteUrl(slugPath);

      // Create new document for fallback case
      const docId = shortId;
      await setDoc(doc(db, "gpx_uploads", docId), {
        filename,
        ...contentField(content),
        uploadedAt: serverTimestamp(),
        userId: user?.uid,
        fileUrl,
        displayPoints: processed.displayPoints,
        metadata: processed.metadata,
        slug,
        shortId,
        displayUrl,
        staticRouteData: null,
        deleted: false,
      });

      onFileParsed(
        content,
        filename,
        fileUrl,
        docId,
        processed.displayPoints,
        displayUrl
      );
    } catch (error) {
      console.error("All fetch methods failed:", error);
      toast({
        title: "Error Loading File",
        description:
          "Could not load existing file. Please try uploading again.",
        variant: "destructive",
      });
    }
  };

  // Upload a validated + hashed file to Firebase and notify the parent.
  // Shared by the normal upload path and the "Upload Anyway" duplicate path.
  const proceedWithUpload = async (
    file: File,
    content: string,
    fileHash: string
  ) => {
    setIsUploading(true);
    setUploadProgress(60);

    try {
      const { fileUrl, displayPoints, docId, displayUrl } =
        await uploadToFirebase(file, content, fileHash);
      setUploadProgress(85);

      // Update rate limit counters
      await checkRateLimits();
      setUploadProgress(100);

      // 🚀 NEW: Pass docId to enable immediate caching + the pretty displayUrl
      onFileParsed(content, file.name, fileUrl, docId, displayPoints, displayUrl);

      toast({
        title: "Upload Successful",
        description:
          "Your GPX file has been uploaded and is ready for analysis.",
        variant: "default",
      });
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload Failed",
        description:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  // Main file handler
  const handleFile = async (file: File) => {
    setUploadError(null);
    currentFileName.current = file.name;
    if (rateLimitExceeded) {
      toast({
        title: "Rate Limit Exceeded",
        description: `You've reached your upload limit. Try again later.`,
        variant: "destructive",
      });
      return;
    }

    // Validate file
    const validationError = validateFile(file);
    if (validationError) {
      toast({
        title: "Invalid File",
        description: validationError,
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      // Read file content
      const rawContent = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsText(file);
      });

      setUploadProgress(15);

      // Validate GPX content
      if (!validateGpxContent(rawContent)) {
        throw new Error("Invalid GPX file format");
      }

      const content = removeBadPoints(rawContent);
      // Storage must hold the same text that gets analyzed.
      if (content !== rawContent) file = new File([content], file.name);

      setUploadProgress(30);

      // Guests get the analysis only: nothing goes to Storage or Firestore.
      if (!user) {
        const { displayPoints } = processGPXUpload(content, file.name);
        onFileParsed(content, file.name, null, null, displayPoints);
        setIsUploading(false);
        setUploadProgress(0);
        return;
      }

      // Generate file hash
      const fileHash = await generateFileHash(content);
      setUploadProgress(45);

      // Check for duplicates — warn the user, but don't block. Stash the
      // already validated + hashed file so "Upload Anyway" can resume instantly.
      const duplicate = await checkForDuplicate(fileHash);
      if (duplicate) {
        setPendingUpload({ file, content, fileHash });
        setDuplicateFound(duplicate);
        setIsUploading(false);
        setUploadProgress(0);
        return;
      }

      // Upload to Firebase
      await proceedWithUpload(file, content, fileHash);
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload Failed",
        description:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred.",
        variant: "destructive",
      });
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  // Event handlers
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Otherwise picking the same file again after an error does nothing.
    e.target.value = "";
    if (file) handleFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (isDisabled) return;
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const isDisabled = isUploading || rateLimitExceeded;

  return (
    <div className="relative">
      {/* Duplicate File Modal */}
      {duplicateFound && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center space-x-3 mb-4">
              <FileX className="w-6 h-6 text-orange-500" />
              <h3 className="text-lg font-semibold">Duplicate File Detected</h3>
            </div>

            <p className="text-gray-600 mb-4">
              You've already uploaded this file:{" "}
              <strong>{duplicateFound.filename}</strong>. You can open your
              existing copy, or upload it again as a new route.
            </p>

            <div className="text-sm text-gray-500 mb-6">
              Previously uploaded:{" "}
              {duplicateFound.uploadedAt?.toDate?.()?.toLocaleDateString() ||
                "Recently"}
            </div>

            <div className="flex flex-col space-y-2">
              <button
                onClick={() => handleDuplicateAction("use")}
                className="w-full bg-emerald-500 text-white px-4 py-2 rounded-lg hover:bg-emerald-600 transition-colors"
              >
                Use Existing File
              </button>
              <button
                onClick={() => handleDuplicateAction("upload")}
                className="w-full bg-white text-emerald-600 border border-emerald-500 px-4 py-2 rounded-lg hover:bg-emerald-50 transition-colors"
              >
                Upload Anyway
              </button>
              <button
                onClick={() => handleDuplicateAction("cancel")}
                className="w-full bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rate Limit Warning */}
      {rateLimitExceeded && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-red-500" />
          <span className="text-sm text-red-700">
            Upload limit reached. You can upload {maxUploadsPerHour} files per
            hour and {maxUploadsPerDay} per day.
          </span>
        </div>
      )}

      {/* The invisible file input fills this box only, so the guest links
          below stay clickable. */}
      <div className="relative">
      <input
        type="file"
        aria-label="Upload a GPX file"
        accept={allowedFileTypes.join(",")}
        onChange={handleInputChange}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 disabled:pointer-events-none"
        disabled={isDisabled}
      />

      <div
        className={`
          relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300
          ${
            isDragging && !isDisabled
              ? "border-emerald-400 bg-emerald-50 scale-105"
              : "border-gray-300 hover:border-emerald-300 hover:bg-emerald-25"
          }
          ${
            isDisabled
              ? "opacity-50 cursor-not-allowed"
              : "cursor-pointer hover:shadow-lg"
          }
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="flex flex-col items-center space-y-4">
          {/* Icon */}
          <div
            className={`
            relative p-4 rounded-full transition-all duration-300
            ${
              isDragging && !isDisabled
                ? "bg-emerald-500 text-white"
                : "bg-gradient-to-br from-emerald-400 to-cyan-500 text-white"
            }
            ${isUploading ? "animate-pulse" : ""}
          `}
          >
            {isUploading ? (
              <div className="animate-spin">
                <Activity className="w-8 h-8" />
              </div>
            ) : (
              <Upload className="w-8 h-8" />
            )}
          </div>

          {/* Progress Bar */}
          {isUploading && (
            <div className="w-full max-w-xs bg-gray-200 rounded-full h-2">
              <div
                className="bg-emerald-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}

          {/* Text content */}
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-gray-800">
              {isUploading ? "Processing GPX..." : "Upload Your Route"}
            </h3>
            <p className="text-gray-600 text-sm">
              {isUploading
                ? "Checking for duplicates and validating data..."
                : "Drop your GPX file here or click to browse"}
            </p>
          </div>

          {/* Features */}
          <div className="flex flex-wrap justify-center items-center gap-x-6 gap-y-1 text-xs text-gray-500">
            <div className="flex items-center space-x-1">
              <MapPin className="w-4 h-4 text-emerald-500" />
              <span>Climbs and grades</span>
            </div>
            <div className="flex items-center space-x-1">
              <Activity className="w-4 h-4 text-emerald-500" />
              <span>Km-by-km splits</span>
            </div>
            <div className="flex items-center space-x-1">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <span>Download for your watch</span>
            </div>
          </div>

          {/* Limits info */}
          <div className="flex flex-col items-center space-y-1 text-xs text-gray-400">
            <div className="bg-gray-50 px-3 py-1 rounded-full">
              {allowedFileTypes.join(", ")} files up to {maxFileSize}MB
            </div>
            <div className="text-xs text-gray-600 max-w-sm">
              {user
                ? "Each upload gets its own link. Anyone with that link can view the analysis and download the GPX, which can show where a run starts."
                : "No account needed. Log in first if you want to save the route and get a link to share."}
            </div>
            {user && (
              <div className="flex flex-wrap justify-center gap-x-4 text-xs text-gray-500">
                <span>
                  Today: {uploadsToday}/{maxUploadsPerDay}
                </span>
                <span>
                  This hour: {uploadsThisHour}/{maxUploadsPerHour}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
      </div>
      {uploadError && (
        <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-left text-sm text-red-700">
          {uploadError}
        </p>
      )}
      {!user && (
        <p className="mt-3 text-center text-sm text-gray-700">
          No file handy?{" "}
          <Link to={SAMPLE_ROUTE.path} className="font-semibold text-emerald-800 underline">
            Try the {SAMPLE_ROUTE.name} sample
          </Link>{" "}
          or{" "}
          <Link
            to={`/login?returnTo=${encodeURIComponent(location.pathname)}`}
            className="font-semibold text-emerald-800 underline"
            data-testid="uploader-login"
          >
            log in to save routes
          </Link>
          .
        </p>
      )}
    </div>
  );
}
