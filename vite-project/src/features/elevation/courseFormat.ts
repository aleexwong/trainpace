/**
 * How course figures read on /race, /preview-route and their prerendered
 * copy. Keep this file free of imports: page-docs.ts loads it from vite.config.
 */

export function formatKm(km: number): string {
  return `${km.toFixed(1)} km`;
}

export function formatMeters(meters: number): string {
  return `${Math.round(meters)} m`;
}
