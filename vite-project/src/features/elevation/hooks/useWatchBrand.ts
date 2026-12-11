/**
 * useWatchBrand
 * Remembers the runner's watch brand in localStorage, so the "Send to Watch"
 * dialog opens on their brand after a refresh or on a later visit.
 */
import { useCallback, useState } from "react";
import { isWatchBrandId, type WatchBrandId } from "../watchBrands";

const WATCH_BRAND_KEY = "trainpace_watch_brand";
const DEFAULT_BRAND: WatchBrandId = "garmin";

function readStoredBrand(): WatchBrandId | null {
  try {
    const value = localStorage.getItem(WATCH_BRAND_KEY);
    return isWatchBrandId(value) ? value : null;
  } catch {
    // Private mode or storage disabled: fall back to the default.
    return null;
  }
}

export function useWatchBrand() {
  const [stored] = useState(readStoredBrand);
  const [brand, setBrandState] = useState<WatchBrandId>(
    stored ?? DEFAULT_BRAND
  );

  const setBrand = useCallback((next: WatchBrandId) => {
    setBrandState(next);
    try {
      localStorage.setItem(WATCH_BRAND_KEY, next);
    } catch {
      // Not saved; the choice still works for this visit.
    }
  }, []);

  /** True when the brand came from an earlier visit. */
  const remembered = stored !== null;

  return { brand, setBrand, remembered };
}
