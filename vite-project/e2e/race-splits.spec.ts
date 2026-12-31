import { test, expect } from "@playwright/test";
import { CalculatorPage } from "./pages/CalculatorPage";
import { PaceBand } from "./pages/PaceBand";
import { RaceSimulatorPage } from "./pages/RaceSimulatorPage";

test.describe("Race splits", () => {
  test.use({ locale: "en-GB", timezoneId: "Europe/London" });

  test("should switch a 50:00 10K from an even pace to a faster second half", async ({ page }) => {
    const calc = new CalculatorPage(page);
    await calc.goto();
    await calc.selectPreset("10K");
    await calc.fillTime("0", "50", "0");
    await calc.calculateAndWaitForResults();

    await expect(calc.splitRow("5")).toHaveText("55:0025:00");
    await expect(calc.splitRow("Finish")).toHaveText("Finish5:0050:00");

    await page.getByRole("button", { name: "Second half 2% faster" }).click();
    await expect(calc.splitRow("5")).toHaveText("55:0325:15");
    await expect(calc.splitRow("6")).toHaveText("64:5730:12");
    await expect(calc.splitRow("Finish")).toHaveText("Finish4:5750:00");
  });

  test("should show mile splits after switching units and expand the full list", async ({ page }) => {
    const calc = new CalculatorPage(page);
    await page.goto("/calculator?d=42.195&t=14400", { waitUntil: "domcontentloaded" });
    await calc.resultsHeading.waitFor();
    await expect(calc.splitRow("20")).toHaveCount(0);

    await page.getByTitle("Toggle pace display unit").click();
    await page.getByRole("button", { name: "Show all splits" }).click();
    await expect(calc.splitRow("20")).toHaveText("209:093:03:05");
    await expect(calc.splitRow("Finish")).toHaveText("Finish9:094:00:00");
  });

  test("should not show splits for an 800m race", async ({ page }) => {
    const calc = new CalculatorPage(page);
    await calc.goto();
    await calc.selectPreset("800m");
    await calc.fillTime("0", "3", "0");
    await calc.calculateAndWaitForResults();
    await expect(page.getByRole("heading", { name: "Race splits" })).toHaveCount(0);
  });
});

test.describe("Pace band", () => {
  test.use({ locale: "en-GB", timezoneId: "Europe/London" });

  test("should print every split of the chosen pacing and nothing else", async ({ page }) => {
    const calc = new CalculatorPage(page);
    const band = new PaceBand(page);
    await band.stubPrintDialog();
    await page.goto("/calculator?d=42.195&t=14400", { waitUntil: "domcontentloaded" });
    await calc.resultsHeading.waitFor();
    await page.getByRole("button", { name: "Second half 2% faster" }).click();

    await band.print();
    await expect(band.band).toBeVisible();
    await expect(calc.resultsHeading).toBeHidden();
    await expect(band.rows).toHaveCount(43);
    // 21 km at 1% slower than 5:41/km.
    await expect(band.rows.nth(20)).toHaveText("212:00:38");
    await expect(band.rows.last()).toHaveText("Finish4:00:00");

    await band.closePrintDialog();
    await expect(band.band).toHaveCount(0);
    await expect(calc.resultsHeading).toBeVisible();
  });

  test("should match the hill-adjusted splits of the simulated course", async ({ page }) => {
    const simulator = new RaceSimulatorPage(page);
    const band = new PaceBand(page);
    await band.stubPrintDialog();
    await simulator.gotoPlan({ course: "boston", goal: "3:59:59" });
    const at30K = await simulator.splitRow("30K").getByRole("cell").nth(2).textContent();

    await band.print();
    await expect(band.band).toContainText("Boston Marathon");
    await expect(band.rows.nth(29)).toHaveText(`30${at30K}`);
    await expect(band.rows.last()).toHaveText("Finish3:59:59");

    // Boston starts downhill, so its band is ahead of an even 28:26 at 5 km.
    const [m, s] = (await band.rows.nth(4).locator("td").last().textContent())!.split(":").map(Number);
    expect(m * 60 + s).toBeLessThan(28 * 60 + 26);
  });
});
