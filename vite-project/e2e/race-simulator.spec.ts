import { test, expect } from "@playwright/test";
import { RaceSimulatorPage } from "./pages/RaceSimulatorPage";

test.describe("Race Simulator for a US runner", () => {
  test.use({ locale: "en-US", timezoneId: "America/New_York" });

  test("should copy a half marathon plan in miles with a link that reopens it", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const simulator = new RaceSimulatorPage(page);
    await simulator.gotoPlan({ course: "boston", goal: "1:59:59", dist: "half" });
    await expect(simulator.splitRow("Finish")).toContainText("13.1 mi");

    await page.getByRole("button", { name: "Copy text" }).click();
    await expect(page.getByRole("button", { name: "✓ Copied!" })).toBeVisible();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toContain("/mi");
    expect(text).not.toMatch(/\bkm\b/);

    await page.goto(text.match(/trainpace\.com(\/simulate\S+)/)![1], { waitUntil: "domcontentloaded" });
    await expect(simulator.splitRow("Finish")).toContainText("1:59:59");
    await expect(simulator.splitRow("Finish")).toContainText("13.1 mi");
  });

  test("should remember a switch to km after a reload", async ({ page }) => {
    const simulator = new RaceSimulatorPage(page);
    await simulator.gotoPlan({ course: "boston", goal: "3:59:59" });
    await page.getByRole("button", { name: "km", exact: true }).click();
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(simulator.splitRow("Finish")).toContainText("42.2 km");
  });
});
