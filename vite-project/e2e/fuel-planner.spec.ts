import { test, expect } from "@playwright/test";
import { FuelPlannerPage } from "./pages/FuelPlannerPage";
import { NavigationHelper } from "./pages/NavigationHelper";

test.describe("Fuel Planner", () => {
  test("should display the fuel planner form", async ({ page }) => {
    const fuelPlanner = new FuelPlannerPage(page);
    await fuelPlanner.goto();

    await expect(fuelPlanner.formCard).toBeVisible();
    await expect(fuelPlanner.raceTypeButton("10k")).toBeVisible();
    await expect(fuelPlanner.raceTypeButton("half")).toBeVisible();
    await expect(fuelPlanner.raceTypeButton("full")).toBeVisible();
    await expect(fuelPlanner.calculateButton).toBeVisible();
    await expect(fuelPlanner.calculateButton).toBeEnabled();
  });

  test("should show time input for 10K race type", async ({ page }) => {
    const fuelPlanner = new FuelPlannerPage(page);
    await fuelPlanner.goto();

    await fuelPlanner.selectRaceType("10k");

    await expect(
      page.getByTestId("fuel-time-minutes").locator("visible=true").first()
    ).toBeVisible();
  });

  test("should show hours and minutes inputs for half marathon", async ({
    page,
  }) => {
    const fuelPlanner = new FuelPlannerPage(page);
    await fuelPlanner.goto();

    await fuelPlanner.selectRaceType("half");

    await expect(
      page.getByTestId("fuel-time-hours").locator("visible=true").first()
    ).toBeVisible();
    await expect(
      page.getByTestId("fuel-time-minutes").locator("visible=true").first()
    ).toBeVisible();
  });

  test("should generate a fuel plan for a 10K", async ({ page }) => {
    const fuelPlanner = new FuelPlannerPage(page);
    await fuelPlanner.goto();

    await fuelPlanner.selectRaceType("10k");
    await fuelPlanner.fillFinishTimeMinutes("50");
    await fuelPlanner.calculateAndWaitForResults();

    await expect(fuelPlanner.resultsCard).toBeVisible();
  });

  test("should generate a fuel plan for a half marathon", async ({ page }) => {
    const fuelPlanner = new FuelPlannerPage(page);
    await fuelPlanner.goto();

    await fuelPlanner.selectRaceType("half");
    await fuelPlanner.fillFinishTimeHoursMinutes("1", "45");
    await fuelPlanner.calculateAndWaitForResults();

    await expect(fuelPlanner.resultsCard).toBeVisible();
  });

  test("should generate a fuel plan for a full marathon", async ({ page }) => {
    const fuelPlanner = new FuelPlannerPage(page);
    await fuelPlanner.goto();

    await fuelPlanner.selectRaceType("full");
    await fuelPlanner.fillFinishTimeHoursMinutes("3", "45");
    await fuelPlanner.calculateAndWaitForResults();

    await expect(fuelPlanner.resultsCard).toBeVisible();
  });

  test("should navigate to fuel planner from nav", async ({ page }) => {
    const nav = new NavigationHelper(page);
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    await nav.goToFuelPlanner();

    await expect(page).toHaveURL(/\/fuel/);
    await expect(
      page.getByRole("heading", { name: /Fuel Planner/i })
    ).toBeVisible();
  });

  test("should keep its canonical link after the app loads", async ({ page }) => {
    const fuel = new FuelPlannerPage(page);
    await fuel.goto();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://trainpace.com/fuel"
    );
  });

  test("should share a link that opens the same plan without the weight", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const fuel = new FuelPlannerPage(page);
    await fuel.goto();
    await fuel.selectRaceType("half");
    await fuel.fillFinishTimeHoursMinutes("2", "0");
    await fuel.fillWeightKg("90");
    await fuel.calculateAndWaitForResults();
    // 90 kg x 0.7 g = 63 g/hour, for 2 hours.
    await expect(fuel.resultsCard).toContainText("126g");

    await fuel.shareButton.click();
    await expect(page.getByText("Link copied", { exact: true })).toBeVisible();
    const link = await page.evaluate(() => navigator.clipboard.readText());
    expect(new URL(link).search).toBe("?raceType=Half&hours=2&minutes=0&carbs=63");

    const friend = await context.newPage();
    const shared = new FuelPlannerPage(friend);
    await friend.goto(link, { waitUntil: "domcontentloaded" });
    await expect(shared.resultsCard).toContainText("63g");
    await expect(shared.resultsCard).toContainText("126g");
  });
});
