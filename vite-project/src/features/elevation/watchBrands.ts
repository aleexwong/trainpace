/**
 * Step-by-step guides for importing a GPX course into each watch brand's app.
 * Kept as data so the dialog stays presentational.
 */

export type WatchBrandId =
  | "garmin"
  | "coros"
  | "suunto"
  | "polar"
  | "apple"
  | "other";

export interface WatchBrand {
  id: WatchBrandId;
  label: string;
  steps: string[];
  note?: string;
}

export const WATCH_BRANDS: WatchBrand[] = [
  {
    id: "garmin",
    label: "Garmin",
    steps: [
      "On a computer, sign in at connect.garmin.com.",
      "Open Training & Planning, then Courses.",
      "Click Import, choose the GPX file, and pick Running as the activity type.",
      "Save the course, then click Send to Device.",
      "Sync your watch. Start a run, open Navigation, then Courses, and choose this route.",
    ],
    note: "The Garmin Connect phone app cannot import GPX files, so use the website. On watches with ClimbPro, the course also shows each climb as you reach it.",
  },
  {
    id: "coros",
    label: "COROS",
    steps: [
      "Move the GPX file to your phone (AirDrop, email or a cloud drive works).",
      "Open the file and share it to the COROS app, or open the COROS app and find Routes, then Import.",
      "Save the route and tap Sync to Watch.",
      "On the watch, start a run and choose the route under Navigation.",
    ],
  },
  {
    id: "suunto",
    label: "Suunto",
    steps: [
      "Move the GPX file to your phone.",
      "Open the file and share it to the Suunto app, or open Map in the Suunto app and choose Import route.",
      "Save the route and make sure it is set to use on your watch.",
      "Sync the watch. Start a run and pick the route from the Navigation options.",
    ],
  },
  {
    id: "polar",
    label: "Polar",
    steps: [
      "On a computer, sign in at flow.polar.com.",
      "Open Favorites, then Routes, and click Import.",
      "Choose the GPX file and save it as a favorite.",
      "Sync your watch with Polar Flow. Pick the route before you start the run.",
    ],
  },
  {
    id: "apple",
    label: "Apple Watch",
    steps: [
      "Apple Watch has no built-in way to load a GPX course.",
      "Install a route app such as WorkOutDoors on your iPhone.",
      "Open the GPX file in the Files app and share it to that app.",
      "Start a workout in the app on your watch and follow the route.",
    ],
  },
  {
    id: "other",
    label: "Other watch",
    steps: [
      "Open the app that came with your watch, on your phone or on its website.",
      "Look for a menu called Courses, Routes or Navigation.",
      "Choose Import or Upload, and pick the GPX file.",
      "Save it, then sync your watch.",
      "On the watch, open the navigation or course menu before you start the run.",
    ],
    note: "If your watch app cannot import GPX files, try Strava or Komoot. Many watches can sync routes from those apps.",
  },
];

/** Advice that is true for every watch brand. */
export const GENERAL_IMPORT_TIPS: string[] = [
  "Import the route at home, not at the start line. Syncing can take a few minutes.",
  "Give the course a clear name, like the race name, so it is easy to find on the watch.",
  "The file keeps the elevation, so climb features such as Garmin ClimbPro can use it.",
  "Course navigation uses more battery. Charge your watch fully before a long run.",
];

export const WATCH_BRAND_IDS = WATCH_BRANDS.map((b) => b.id);

export function isWatchBrandId(value: unknown): value is WatchBrandId {
  return (
    typeof value === "string" &&
    (WATCH_BRAND_IDS as string[]).includes(value)
  );
}
