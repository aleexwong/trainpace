/**
 * Short, per-brand steps for loading a downloaded .gpx course onto a watch.
 * Written at B2 English (see .claude/skills/b2-english). Checked against each
 * vendor's help pages in December 2026; menus move, so re-check the links
 * below when you edit a step.
 *
 * Garmin: https://www8.garmin.com/manuals/webhelp/GUID-EECCAC99-90D6-4AB1-9A3A-EC433D3365E2/EN-US/GUID-5613803C-5BEB-4EC8-A267-1AF59665F9A3.html
 * COROS:  https://support.coros.com/hc/en-us/articles/360040243352
 * Suunto: https://www.suunto.com/Support/faq-articles/suunto-app/what-files-can-i-import-to-the-suunto-app/
 */

export interface WatchGuide {
  id: string;
  brand: string;
  steps: string[];
  /** Shown above the steps: most people download on their phone. */
  phoneTip?: string;
  note?: string;
  helpUrl?: string;
}

export const WATCH_GUIDES: WatchGuide[] = [
  {
    id: "garmin",
    brand: "Garmin",
    phoneTip:
      "On an Android phone, open the downloaded file and choose Garmin Connect. On an iPhone, follow the steps below on a computer.",
    steps: [
      "On a computer, open Garmin Connect in your browser and sign in.",
      "Go to Training & Planning, then Courses, and choose Import.",
      "Select the .gpx or .fit file, choose Running as the course type, and save the course.",
      "Open the course and choose Send to Device. Your watch gets it at the next sync.",
      "On the watch, start a Run, then open Navigation and Courses to follow it.",
      "Gel stops become course points. The watch alerts you as you get close, and Up Ahead shows the distance to the next one.",
    ],
    note: "The .gpx file is the safest choice. The .fit file keeps the gel icon on each stop, but if Garmin Connect will not open it, copy it to the watch over USB, into the GARMIN/NewFiles folder. Most Garmin watches hold about 50 course points, and turns count too.",
    helpUrl:
      "https://www8.garmin.com/manuals/webhelp/GUID-EECCAC99-90D6-4AB1-9A3A-EC433D3365E2/EN-US/GUID-5613803C-5BEB-4EC8-A267-1AF59665F9A3.html",
  },
  {
    id: "coros",
    brand: "COROS",
    steps: [
      "Download the .gpx file on your phone.",
      "Open the file and choose the COROS app when your phone asks which app to use.",
      "Tap Save to keep the route in the app.",
      "Choose to sync the route to your watch.",
    ],
    note: "GPX import works on most current COROS watches. Check the COROS help page if the route does not appear.",
    helpUrl: "https://support.coros.com/hc/en-us/articles/360040243352",
  },
  {
    id: "suunto",
    brand: "Suunto",
    steps: [
      "Download the .gpx file on your phone.",
      "Open the map view in the Suunto app and tap the plus (+) button.",
      "Choose Import route and pick the .gpx file.",
      "Save the route and turn on Use in watch. It syncs at the next connection.",
    ],
    helpUrl:
      "https://www.suunto.com/Support/faq-articles/suunto-app/what-files-can-i-import-to-the-suunto-app/",
  },
  {
    id: "apple",
    brand: "Apple Watch",
    steps: [
      "The built-in Workout app cannot follow a .gpx file, so you need a third-party app.",
      "Install a route app such as WorkOutDoors on your iPhone and Apple Watch.",
      "Download the .gpx file on your iPhone, tap Share, and send it to the app.",
      "Start the workout from the app on your watch and choose the route.",
    ],
  },
];
