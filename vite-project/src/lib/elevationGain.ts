/** DOM-free so build scripts can share the exact method. */
/**
 * Climbs smaller than this (metres) are treated as GPS/barometer noise.
 * Adding up every tiny rise counts jitter as climbing: on a noisy recording
 * that can double or triple the real gain. 3 m is in the usual 2–5 m range
 * that watch makers and route sites use.
 */
export const ELEVATION_NOISE_THRESHOLD_M = 3;

/**
 * Total climb in metres, ignoring rises smaller than `threshold`.
 *
 * Hysteresis: keeps a reference elevation that only moves when the route has
 * gone at least `threshold` up or down from it. A rise of `threshold` or more
 * is counted and moves the reference up; a drop of `threshold` or more moves
 * it down. Smaller wobbles in either direction move nothing, so a long climb
 * made of many small steps still counts in full, but ±1–2 m of jitter never
 * adds anything. (Letting the reference follow every small dip would measure
 * each climb from the bottom of a wobble and count the noise again.)
 */
export function elevationGainWithThreshold(
  elevations: number[],
  threshold: number = ELEVATION_NOISE_THRESHOLD_M
): number {
  if (elevations.length === 0) return 0;
  let gain = 0;
  let reference = elevations[0];
  for (const ele of elevations) {
    if (ele - reference >= threshold) {
      gain += ele - reference;
      reference = ele;
    } else if (reference - ele >= threshold) {
      reference = ele;
    }
  }
  return gain;
}
