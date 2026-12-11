/**
 * SendToWatchButton
 * Opens a dialog where the runner downloads the route as a GPX file and reads
 * short, brand-specific steps for putting it on their watch as a course.
 *
 * There is no direct push to any watch: each brand needs partner API access
 * for that. Every big brand already imports GPX through its own app.
 */
import { useState } from "react";
import { Download, Watch } from "lucide-react";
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
import { GENERAL_IMPORT_TIPS, WATCH_BRANDS } from "../watchBrands";
import { useWatchBrand } from "../hooks/useWatchBrand";
import {
  trackSendToWatchClosed,
  trackSendToWatchOpened,
  trackWatchBrandSelected,
  type RouteKind,
} from "../watchAnalytics";

interface SendToWatchButtonProps {
  onDownload: (brand?: string) => Promise<boolean>;
  downloading: boolean;
  error: string | null;
  disabled?: boolean;
  /** For analytics: a shared link or the runner's own fresh upload. */
  routeKind: RouteKind;
}

export function SendToWatchButton({
  onDownload,
  downloading,
  error,
  disabled = false,
  routeKind,
}: SendToWatchButtonProps) {
  const [open, setOpen] = useState(false);
  // Remembered in localStorage, so a refresh or a later visit opens on the
  // runner's own brand.
  const { brand: brandId, setBrand: setBrandId, remembered } = useWatchBrand();
  const [downloaded, setDownloaded] = useState(false);
  const brand = WATCH_BRANDS.find((b) => b.id === brandId) ?? WATCH_BRANDS[0];

  const handleDownload = async () => {
    const ok = await onDownload(brandId);
    if (ok) setDownloaded(true);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          trackSendToWatchOpened({ routeKind, brand: brandId, remembered });
        } else {
          trackSendToWatchClosed({ brand: brandId, downloaded, routeKind });
          setDownloaded(false);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" disabled={disabled} aria-label="Send to Watch">
          <Watch className="h-4 w-4 sm:mr-2" />
          <span className="hidden sm:inline">Send to Watch</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto text-left">
        <DialogHeader>
          <DialogTitle>Put this route on your watch</DialogTitle>
          <DialogDescription>
            Download the route as a GPX file. Then import it into your watch
            app as a course, and your watch can guide you and show the climbs
            ahead.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Button
            onClick={handleDownload}
            disabled={downloading}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <Download className="h-4 w-4 mr-2" />
            {downloading
              ? "Preparing file…"
              : downloaded
              ? "Download again"
              : "Download GPX file"}
          </Button>
          {downloaded && !error && (
            <p className="text-sm text-emerald-700" role="status">
              Done. Check your Downloads folder, then follow the steps below.
            </p>
          )}
          {error && (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}

          <div>
            <p className="text-sm font-medium text-gray-800 mb-2">
              Which watch do you use?
            </p>
            <div className="flex flex-wrap gap-2">
              {WATCH_BRANDS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={b.id === brandId}
                  onClick={() => {
                    if (b.id === brandId) return;
                    setBrandId(b.id);
                    trackWatchBrandSelected(b.id, routeKind);
                  }}
                  className={cn(
                    "rounded-full border px-3 py-1 text-sm transition-colors",
                    b.id === brandId
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800 font-medium"
                      : "border-gray-300 text-gray-700 hover:bg-gray-50"
                  )}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          {remembered && (
            <p className="text-xs text-gray-500 -mt-2">
              We remember your watch on this device.
            </p>
          )}

          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
            <ol className="list-decimal pl-5 space-y-2 text-sm text-gray-700">
              {brand.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            {brand.note && (
              <p className="mt-3 text-xs text-gray-500">{brand.note}</p>
            )}
          </div>

          <details className="rounded-lg border border-gray-200 p-4 text-sm text-gray-700">
            <summary className="cursor-pointer font-medium text-gray-800">
              Tips for any watch
            </summary>
            <ul className="mt-3 list-disc pl-5 space-y-2">
              {GENERAL_IMPORT_TIPS.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </details>

          <p className="text-xs text-gray-500">
            Menu names can change when the watch apps update. If a step does
            not match, look for “Courses”, “Routes” or “Import” in the app.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default SendToWatchButton;
