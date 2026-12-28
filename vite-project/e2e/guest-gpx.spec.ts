import { resolve } from "node:path";
import { test, expect, type Page, type Route } from "@playwright/test";

test("a guest can analyze their own GPX without logging in", async ({ page }) => {
  // Stub the API so the test does not depend on an external server.
  await page.route("**/api/analyze-gpx-cache", async (route) => {
    const { raceName, basePaceMinPerKm, gradeThreshold } = route.request().postDataJSON();
    await route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: {
        message: "ok",
        raceName,
        goalPace: basePaceMinPerKm,
        totalDistanceKm: 11.08,
        elevationGain: 65.5,
        profile: [
          { distanceKm: 0, elevation: 20 },
          { distanceKm: 5, elevation: 35 },
          { distanceKm: 11.08, elevation: 20 },
        ],
        metadata: {
          pointCount: 3,
          hasElevationData: true,
          analysisParameters: { basePaceMinPerKm, gradeThreshold },
        },
      },
    });
  });

  await page.goto("/elevation-finder");
  await page.getByLabel("Upload a GPX file").setInputFiles(resolve("e2e/test-loop.gpx"));

  await expect(page.getByRole("button", { name: "Upload New Route" })).toBeVisible();
  // Nothing was saved, so there is no link to share.
  await expect(page).toHaveURL(/\/elevation-finder$/);
  await expect(page.getByRole("button", { name: "Share", exact: false })).toHaveCount(0);
});

const API = "**/api/analyze-gpx-cache";
const points = (n: number) =>
  Array.from({ length: n }, (_, i) => `<trkpt lat="${49 + i / 1e4}" lon="-123"><ele>${i}</ele></trkpt>`).join("");
const gpxFile = (name: string, extra = "") => ({
  name,
  mimeType: "application/gpx+xml",
  buffer: Buffer.from(
    `<gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1"><trk><trkseg>${points(50)}${extra}</trkseg></trk></gpx>`
  ),
});
const headers = { "access-control-allow-origin": "*" };
const reply = (route: Route, elevationGain: number) =>
  route.fulfill({
    headers,
    json: {
      message: "ok",
      raceName: route.request().postDataJSON().raceName,
      totalDistanceKm: 10,
      elevationGain,
      profile: [
        { distanceKm: 0, elevation: 1 },
        { distanceKm: 10, elevation: 9 },
      ],
      metadata: { pointCount: 2, hasElevationData: true },
    },
  });
const input = (page: Page) => page.getByLabel("Upload a GPX file");
const analyzed = (page: Page) => page.getByRole("button", { name: "Upload New Route" });

for (const [name, fulfill, message] of [
  ["a file the API finds too large", { status: 413, body: "too large" }, "too large to analyze"],
  ["an empty reply", { json: {} }, "came back empty"],
  ["a reply that is not JSON", { body: "<html>" }, "Could not reach the analysis service"],
] as const) {
  test(`${name} shows an error, and an immediate retry of the same file works`, async ({ page }) => {
    let calls = 0;
    await page.route(API, (route) =>
      ++calls === 1 ? route.fulfill({ headers, ...fulfill }) : reply(route, 10)
    );
    await page.goto("/elevation-finder");
    await input(page).setInputFiles(gpxFile("run.gpx"));
    await expect(page.getByText(message)).toBeVisible();
    // An input that still holds the file fires no change event when a runner
    // picks that file again.
    await expect(input(page)).toHaveValue("");
    await input(page).setInputFiles(gpxFile("run.gpx"));
    await expect(analyzed(page)).toBeVisible();
  });
}

test("a late reply for an earlier file does not replace the newer one", async ({ page }) => {
  let releaseFirst = () => {};
  const firstHeld = new Promise<void>((resolve) => (releaseFirst = resolve));
  await page.route(API, async (route) => {
    const isFirst = route.request().postDataJSON().raceName === "first.gpx";
    if (isFirst) {
      await firstHeld;
      // The late failure would show an error over the second route.
      await route.fulfill({ status: 500, headers, json: { error: "late reply" } });
    } else {
      await reply(route, 10);
    }
  });
  await page.goto("/elevation-finder");
  const firstSent = page.waitForRequest(API);
  await input(page).setInputFiles(gpxFile("first.gpx"));
  await firstSent;
  await input(page).setInputFiles(gpxFile("second.gpx"));
  await expect(analyzed(page)).toBeVisible();

  const lateReply = page.waitForResponse((r) => r.status() === 500);
  releaseFirst();
  await lateReply;
  await page.waitForTimeout(300);
  await expect(page.getByText("late reply")).toHaveCount(0);
  await expect(page.getByText("second", { exact: true })).toBeVisible();
});

test("stray 0,0 points are not sent for analysis", async ({ page }) => {
  let sent = "";
  await page.route(API, (route) => {
    sent = route.request().postDataJSON().gpx;
    return reply(route, 10);
  });
  await page.goto("/elevation-finder");
  await input(page).setInputFiles(gpxFile("glitch.gpx", '<trkpt lat="0" lon="0"/>'));
  await expect(analyzed(page)).toBeVisible();
  expect(sent.match(/<trkpt/g)).toHaveLength(50);
});

test("a file dropped outside the box does not replace the page", async ({ page }) => {
  await page.goto("/elevation-finder");
  await expect(input(page)).toBeAttached();
  const prevented = (selector: string) =>
    page.evaluate((selector) => {
      const event = new DragEvent("drop", { bubbles: true, cancelable: true });
      document.querySelector(selector)!.dispatchEvent(event);
      return event.defaultPrevented;
    }, selector);
  expect(await prevented("h1")).toBe(true);
  // The input must keep the browser's own drop handling, which uploads the file.
  expect(await prevented('input[type="file"]')).toBe(false);
});
