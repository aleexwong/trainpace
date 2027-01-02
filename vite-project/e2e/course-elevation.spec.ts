import { test, expect } from "@playwright/test";
import manifest from "../src/data/course-elevation.json" with { type: "json" };

// Boston's gain/loss is derived from its course profile (scripts/buildCourseElevation.ts),
// never asserted as a typed-in number here.
const { gainM, lossM } = manifest.courses.boston;
const NOTE = /rises and drops under 3 m are ignored/i;

test.describe("Boston shows one elevation figure everywhere", () => {
  for (const width of [390, 1280]) {
    test(`race prep, preview, picker and Sub-4 result agree at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });

      // E2E runs against a dummy Firebase project, so this covers the bundled
      // figures; the Firestore override path is unit-tested (courseGainLoss).
      await page.goto("/race/boston-marathon");
      const prep = page.getByText("Elevation Gain", { exact: true }).locator("..");
      await expect(prep).toContainText(`${gainM} m`);
      await expect(page.getByText("Elevation Loss", { exact: true }).locator("..")).toContainText(`${lossM} m`);
      await expect(page.getByText(NOTE).first()).toBeVisible();

      await page.goto("/preview-route/boston");
      await expect(page.getByText("Elevation Gain", { exact: true }).locator("../..")).toContainText(`${gainM} m`);
      await expect(page.getByText(NOTE).first()).toBeVisible();
      await expect(page.getByText(new RegExp(`${gainM}m \\(\\d+ft\\) of elevation gain`)).first()).toBeAttached();

      await page.goto("/simulate?course=boston&goal=3%3A59%3A59");
      await expect(page.getByText(`+${gainM}m / -${lossM}m`).first()).toBeVisible();
      await page.getByRole("button", { name: /^Simulate$/ }).click();
      const tile = page.getByText("Elevation gain", { exact: true }).locator("..");
      await expect(tile).toContainText(`+${gainM}m`);
      await expect(tile).toContainText(NOTE);
    });
  }

  test("an unmeasured course keeps working without the measured label", async ({ page }) => {
    await page.goto("/preview-route/chicago");
    await expect(page.getByText("Elevation Gain", { exact: true })).toBeVisible();
    await expect(page.getByText(NOTE)).toHaveCount(0);
  });
});
