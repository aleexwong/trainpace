import { test, expect } from "@playwright/test";
import { CalculatorPage } from "./pages/CalculatorPage";

test.describe("Pace Calculator plausibility guard", () => {
  test("a 2:00 5K errors with no zones and no plan link", async ({ page }) => {
    const calc = new CalculatorPage(page);
    await calc.goto();
    await calc.selectPreset("5K");
    await calc.fillTime("", "2", "0");
    await calc.calculate();

    await expect(page.getByText(/outside what the pace model covers/i)).toBeVisible();
    await expect(calc.resultsHeading).toBeHidden();
    await expect(page.getByRole("link", { name: /Build plan/i })).toHaveCount(0);
  });

  test("a valid result builds a plan link; editing to 2:00 cannot reuse it", async ({ page }) => {
    const calc = new CalculatorPage(page);
    await calc.goto();
    await calc.selectPreset("5K");
    await calc.fillTime("", "25", "0");
    await calc.calculateAndWaitForResults();

    const link = page.getByRole("link", { name: /Build plan/i });
    await expect(link).toBeVisible();
    const href = await link.getAttribute("href");
    expect(href).toMatch(/^\/plan\?easy=/);

    await page.getByRole("button", { name: /Edit/i }).first().click();
    await calc.fillTime("", "2", "0");
    await calc.calculate();
    await expect(page.getByText(/outside what the pace model covers/i)).toBeVisible();
    await expect(calc.resultsHeading).toBeHidden();
    await expect(page.getByRole("link", { name: /Build plan/i })).toHaveCount(0);

    // The earlier valid link still imports cleanly.
    await page.goto(href!);
    await expect(page.getByText(/Paces imported from Pace Calculator/i)).toBeVisible();
  });
});

test.describe("Plan import boundary", () => {
  test("refuses impossible paces in the URL", async ({ page }) => {
    await page.goto("/plan?easy=0:28-0:31&tempo=0:25&interval=0:22&race=0:24");
    await page.waitForLoadState("networkidle");
    await expect(page.getByText(/Paces imported/i)).toHaveCount(0);
  });

  test("an invalid saved draft does not import its paces", async ({ page }) => {
    await page.goto("/plan");
    await page.evaluate(() =>
      localStorage.setItem(
        "trainpace_plan_inputs",
        JSON.stringify({
          raceDate: "2099-05-01",
          availableDays: [1, 3, 5],
          paceResults: { easy: "0:28", tempo: "0:25", interval: "0:22", race: "0:24" },
        })
      )
    );
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(page.getByText(/Paces imported/i)).toHaveCount(0);
    await expect(page.getByText(/0:28/)).toHaveCount(0);
  });
});
