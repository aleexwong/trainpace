import { test, expect, type Page } from "@playwright/test";

const pageViews = (page: Page) =>
  page.evaluate(
    () =>
      ((window as unknown as { dataLayer?: ArrayLike<unknown>[] }).dataLayer ?? []).filter(
        (entry) => entry[0] === "event" && entry[1] === "Page View"
      ).length
  );

// The event was once sent from the component body, so every keystroke re-sent it.
for (const path of ["/calculator", "/fuel"]) {
  test(`${path} does not re-send its page view while the form is used`, async ({ page }) => {
    await page.goto(path);
    await expect.poll(() => pageViews(page)).toBeGreaterThan(0);
    const input = page.locator("main input:visible").first();
    await input.click();
    const before = await pageViews(page);
    await input.pressSequentially("12");
    await expect(input).not.toHaveValue("");
    expect(await pageViews(page)).toBe(before);
  });
}
