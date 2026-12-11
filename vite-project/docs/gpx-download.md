# Download GPX and the watch guide

Elevation Finder has a **Download GPX** button next to Share. It opens a dialog
with a download button and short steps for Garmin, COROS, Suunto and Apple Watch.

## Where the file comes from

`resolveGpxForDownload()` in `src/features/elevation/gpxExport.ts` tries these in
order and stops at the first one that looks like real GPX (a `<gpx>` root and at
least one `<trkpt>` or `<rtept>`):

1. The GPX text already in memory (a fresh upload, or a shared route whose
   analysis was not cached).
2. `content` on the `gpx_uploads` doc (files under 1 MB).
3. The original in Firebase Storage (`storageRef`, then `fileUrl`).
4. A rebuild from `displayPoints` (about 300 points). The dialog tells the user
   it is a simplified copy.

Sources 1–3 give the original file byte for byte. A shared route that loads from
the analysis cache has no GPX text in memory, so the download reads Storage. That
is one extra read, and only when someone clicks Download.

The watch steps live in `src/features/elevation/watchGuides.ts`, with the vendor
help pages they were checked against. Vendor menus change, so re-check the links
when you edit a step.

## Automated tests

`npm run test:unit` (also runs in CI). `src/features/elevation/__tests__/gpxExport.test.ts`:

- Validates generated files against the official GPX 1.1 schema
  (`__tests__/fixtures/gpx-1.1.xsd`, via `xmllint-wasm`). A test also proves the
  validator rejects a bad file, so an empty error list is meaningful.
- Round trip: builds a Strava-style upload, runs `processGPXUpload`, then checks
  that the download is the original byte for byte (memory, Firestore and Storage
  paths), and that the simplified fallback re-uploads to the same name, distance,
  gain and end points.
- Names with `&`, `<` and quotes; bad coordinates; HTML error pages from Storage;
  file names.

## Manual test plan (no watch needed)

Use a real route, for example a Strava or race-site GPX export.

**A. Fresh upload**

1. Go to `/elevation-finder`, upload the GPX, wait for the analysis.
2. Click **Download GPX**, then **Download .gpx file**.
3. Check the file name is the route name with `.gpx` at the end.
4. Compare it with the file you uploaded (`diff a.gpx b.gpx` or compare file
   sizes). It should be the same.

**B. Shared link (cached analysis, read from Storage)**

1. Copy the share link from A. Open it in a private window, signed out.
2. Download again. The file should be the same as A, with no "simplified" notice.
3. Repeat with a file over 1 MB (it is not stored on the Firestore doc).

**C. Check the file opens in course tools**

These need no watch:

- **gpx.studio** (website, no account): drag the file in. The line on the map and
  the elevation chart should match TrainPace.
- **Garmin Connect web** (free account, no device needed to import): Training &
  Planning → Courses → Import. The course should show the same distance and
  similar elevation gain. *Send to Device* needs a paired watch, so stop there.
- **Re-upload to TrainPace**: upload the downloaded file. Distance and gain should
  match the first analysis.

**D. Phones**

- iPhone Safari: the download goes to Files (Downloads). Open it with Share to
  check the app list appears.
- Android Chrome: the file appears in Downloads, and opening it offers apps that
  accept GPX (Garmin Connect, COROS, Suunto, if installed).

**E. Dialog**

- Each brand tab shows its own steps. The help links open in a new tab.
- On a 390 px wide screen the dialog fits and scrolls.
