import { test, expect } from "@playwright/test";
import { CalculatorPage } from "./pages/CalculatorPage";

// Expected paces: a 4:00:00 marathon is 9:09/mi, and easy is 20-30% slower.
const EASY_MI = "10:58-11:53 min/miles";
const EASY_KM = "6:49-7:23 min/km";

async function calculateFourHourMarathon(calc: CalculatorPage) {
  await calc.selectPreset("Marathon");
  await calc.fillTime("4", "0", "0");
  await calc.calculateAndWaitForResults();
}

test.describe("Pace units for a US runner", () => {
  test.use({ locale: "en-US", timezoneId: "America/New_York" });

  test("should show paces per mile without touching a toggle", async ({ page }) => {
    const calc = new CalculatorPage(page);
    await calc.goto();
    await calculateFourHourMarathon(calc);
    await expect(page.getByText(EASY_MI).first()).toBeVisible();
  });

  test("should treat a preset as its real distance after switching to miles", async ({ page }) => {
    const calc = new CalculatorPage(page);
    await calc.goto();
    await page.getByRole("button", { name: /^km\s*mi$/ }).click();
    await calculateFourHourMarathon(calc);
    await expect(page.getByText(EASY_MI).first()).toBeVisible();
  });

  test("should remember a switch to km after a reload", async ({ page }) => {
    const calc = new CalculatorPage(page);
    await calc.goto();
    await calculateFourHourMarathon(calc);
    await page.getByTitle("Toggle pace display unit").click();
    await expect(page.getByText(EASY_KM).first()).toBeVisible();

    await calc.goto();
    await calculateFourHourMarathon(calc);
    await expect(page.getByText(EASY_KM).first()).toBeVisible();
  });

  test("should start the VDOT calculator in miles", async ({ page }) => {
    await page.goto("/vdot?d=42195&t=14400", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("button", { name: "Pace unit: min/mi. Switch unit" }),
    ).toBeVisible();
  });
});

// Many browsers outside the US are set to en-US.
for (const timezoneId of ["Europe/Berlin", "America/Toronto"]) {
  test.describe(`Pace units in ${timezoneId}`, () => {
    test.use({ locale: "en-US", timezoneId });

    test("should show paces per km", async ({ page }) => {
      const calc = new CalculatorPage(page);
      await calc.goto();
      await calculateFourHourMarathon(calc);
      await expect(page.getByText(EASY_KM).first()).toBeVisible();
    });
  });
}
