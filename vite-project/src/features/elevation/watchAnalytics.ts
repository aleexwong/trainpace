/**
 * PostHog events for the "Send to Watch" funnel:
 *   send_to_watch_opened → send_to_watch_brand_selected → gpx_downloaded
 *   (or gpx_download_failed) → send_to_watch_closed
 *
 * Every event carries `route_kind` so shared links and fresh uploads can be
 * compared. Keep event names stable: PostHog insights reference them.
 */
import posthog from "posthog-js";

export type RouteKind = "shared" | "upload";
export type GpxSource = "original" | "rebuilt";

export function trackSendToWatchOpened(props: {
  routeKind: RouteKind;
  /** Brand the dialog opens on. */
  brand: string;
  /** True when that brand was saved on an earlier visit. */
  remembered: boolean;
}) {
  posthog.capture("send_to_watch_opened", {
    route_kind: props.routeKind,
    brand: props.brand,
    remembered_brand: props.remembered,
  });
}

export function trackWatchBrandSelected(brand: string, routeKind: RouteKind) {
  posthog.capture("send_to_watch_brand_selected", {
    brand,
    route_kind: routeKind,
  });
}

export function trackGpxDownloaded(props: {
  brand: string;
  source: GpxSource;
  routeKind: RouteKind;
}) {
  posthog.capture("gpx_downloaded", {
    brand: props.brand,
    source: props.source,
    route_kind: props.routeKind,
  });
}

export function trackGpxDownloadFailed(props: {
  brand: string;
  reason: "no_source" | "error";
  routeKind: RouteKind;
}) {
  posthog.capture("gpx_download_failed", {
    brand: props.brand,
    reason: props.reason,
    route_kind: props.routeKind,
  });
}

export function trackSendToWatchClosed(props: {
  brand: string;
  downloaded: boolean;
  routeKind: RouteKind;
}) {
  posthog.capture("send_to_watch_closed", {
    brand: props.brand,
    downloaded: props.downloaded,
    route_kind: props.routeKind,
  });
}
