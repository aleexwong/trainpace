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

/** Meta description of a course page. Keep it under 160 characters. */
export function courseDescription(course: {
  name: string;
  distance: number;
  elevationGain: number;
  elevationLoss: number;
}): string {
  return `${course.name} elevation profile: ${formatMeters(course.elevationGain)} gain and ${formatMeters(
    course.elevationLoss
  )} loss over ${formatKm(course.distance)}, with segment pacing, fueling notes, and race tips.`;
}
