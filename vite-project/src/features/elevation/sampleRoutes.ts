/**
 * A route signed-out visitors can open to see Elevation Finder working before
 * they log in to upload their own. The id is the Boston `slug` in
 * src/data/marathon-data.json (a public gpx_uploads doc); it is copied here
 * so the uploader does not pull the whole race dataset into its chunk.
 */
export const SAMPLE_ROUTE = {
  name: "Boston Marathon",
  path: "/elevation-finder/rIeYOrMr0HWRUVkefPSp",
} as const;
