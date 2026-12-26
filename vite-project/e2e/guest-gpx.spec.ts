import { resolve } from "node:path";
import { test, expect } from "@playwright/test";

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
