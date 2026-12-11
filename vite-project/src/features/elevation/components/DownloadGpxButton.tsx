/**
 * Download GPX Button
 * Opens a dialog to save the route as a .gpx file, with short steps for
 * loading it onto a Garmin, COROS, Suunto or Apple Watch.
 */

import { useState } from "react";
import { Download, ExternalLink, Watch } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useGpxDownload } from "../hooks/useGpxDownload";
import { WATCH_GUIDES } from "../watchGuides";
import type { ExportPoint } from "../gpxExport";

interface DownloadGpxButtonProps {
  gpxText: string | null;
  content?: string | null;
  storageRef?: string | null;
  fileUrl?: string | null;
  displayPoints?: ExportPoint[] | null;
  name: string | null;
  disabled?: boolean;
}

export function DownloadGpxButton({
  gpxText,
  content,
  storageRef,
  fileUrl,
  displayPoints,
  name,
  disabled = false,
}: DownloadGpxButtonProps) {
  const [open, setOpen] = useState(false);
  const [brand, setBrand] = useState(WATCH_GUIDES[0].id);
  const { download, downloading, error, simplified } = useGpxDownload({
    gpxText,
    content,
    storageRef,
    fileUrl,
    displayPoints,
    name,
  });

  const guide = WATCH_GUIDES.find((g) => g.id === brand) ?? WATCH_GUIDES[0];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" disabled={disabled} data-testid="download-gpx-open">
          <Download className="h-4 w-4 sm:mr-2" />
          {/* Phones get a short word, not a bare icon next to Share's icon. */}
          <span className="ml-1.5 sm:hidden" aria-hidden="true">GPX</span>
          <span className="sr-only sm:not-sr-only">Download GPX</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg text-left max-h-[90vh] overflow-y-auto">
        <DialogHeader className="text-left">
          <DialogTitle className="flex items-center gap-2">
            <Watch className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            Put this route on your watch
          </DialogTitle>
          <DialogDescription>
            Download the route as a .gpx file. Then import it in your watch
            app as a course.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Button
            onClick={download}
            disabled={downloading}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
            data-testid="download-gpx-file"
          >
            <Download className="h-4 w-4 mr-2" />
            {downloading ? "Preparing file…" : "Download .gpx file"}
          </Button>
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
          {simplified && !error && (
            <p className="text-sm text-amber-700" data-testid="download-gpx-simplified">
              We could not load your original file, so this file is a
              simplified copy of the route (about 300 points). It is fine for
              following the course, but it has less detail.
            </p>
          )}
        </div>

        <div className="pt-2">
          <h3 className="text-sm font-semibold text-gray-800 mb-2">
            How to load it onto your watch
          </h3>
          <div role="tablist" aria-label="Watch brand" className="flex flex-wrap gap-2 mb-3">
            {WATCH_GUIDES.map((g) => (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={g.id === brand}
                aria-controls="watch-guide-panel"
                onClick={() => setBrand(g.id)}
                className={cn(
                  "rounded-full border px-3 py-1 text-sm transition-colors",
                  g.id === brand
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                    : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                )}
              >
                {g.brand}
              </button>
            ))}
          </div>

          <div id="watch-guide-panel" role="tabpanel" aria-label={`${guide.brand} steps`}>
            <ol className="list-decimal pl-5 space-y-1.5 text-sm text-gray-700">
              {guide.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            {guide.note && <p className="mt-2 text-xs text-gray-500">{guide.note}</p>}
            {guide.helpUrl && (
              <a
                href={guide.helpUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs text-emerald-700 hover:underline"
              >
                {guide.brand} help page
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
