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

/** Where a course's elevation gain and loss come from, in words for the page. */
export const ELEVATION_SOURCE_NOTES = {
  gpx: "Elevation is measured from the course's GPX track. Rises and drops under 3 m are ignored.",
  organiser: "Elevation gain and loss are based on the race organiser's figures.",
  // Heights sampled every 50 m along the route; median of 20 runs with shifted samples.
  // Only for courses where the same method matches a known figure (it fails in dense cities).
  terrain: "We measured elevation gain and loss from USGS terrain data, to the nearest 10 m.",
  estimate: "Elevation gain and loss are estimates. Published figures for this course vary.",
} as const;

export function elevationSourceNote(source: string): string {
  return ELEVATION_SOURCE_NOTES[source as keyof typeof ELEVATION_SOURCE_NOTES];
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
