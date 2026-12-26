import { test, expect } from "@playwright/test";
import { CalculatorPage } from "./pages/CalculatorPage";
import { RegisterPage } from "./pages/RegisterPage";

// Sign-up is answered here and Firestore is blocked, so this covers the trip
// through the app's real routes. The write itself is covered by
// src/hooks/__tests__/usePendingSave.test.tsx and firestore-tests/.
test.describe("Guest pace plan save", () => {
  test("should return to the calculator after sign-up, with the plan still waiting to save", async ({
    page,
  }) => {
    await page.route(/^https:\/\/firestore\.googleapis\.com\//, (r) => r.abort());
    await page.route(/^https:\/\/identitytoolkit\.googleapis\.com\//, (r) => {
      const user = { localId: "runner-a", email: "runner@example.test" };
      return r.fulfill({
        json: r.request().url().includes("accounts:lookup")
          ? { users: [user] }
          : { ...user, idToken: "e30.eyJleHAiOjQxMDI0NDQ4MDB9.x", refreshToken: "r", expiresIn: "3600" },
      });
    });

    const calc = new CalculatorPage(page);
    await calc.goto();
    await calc.selectPreset("10K");
    await calc.fillTime("", "45", "30");
    await calc.calculateAndWaitForResults();
    await calc.savePlan();

    const register = new RegisterPage(page);
    await expect(register.heading).toBeVisible();
    await expect(register.signInLink).toHaveAttribute("href", /^\/login\?returnTo=%2Fcalculator/);
    await register.register("Test Runner", "runner@example.test", "long-enough-password");

    await expect(page).toHaveURL(/\/calculator\?savePlan=true$/);
    await expect(calc.heading).toBeVisible();
    const waiting = await page.evaluate(() =>
      JSON.parse(sessionStorage.getItem("pending_pace_plan") ?? "null"),
    );
    expect(waiting.id).toBeTruthy();
    expect(waiting.data).toMatchObject({ distance: 10, totalSeconds: 2730 });
  });
});
