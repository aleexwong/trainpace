import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { PaceBandPage } from "./pages/PaceBandPage";

test.describe("Pace band", () => {
  test("should download a PDF with the right splits at the right size", async ({ page }) => {
    const band = new PaceBandPage(page);
    await band.goto("?race=marathon&goal=14400&every=5km&wrist=170");
    await expect(band.preview()).toBeVisible();

    // One arrow key press is 0.5 cm.
    await band.wristSlider.press("ArrowRight");
    await expect(band.wristSize).toHaveText("17.5 cm (6.9 in)");
    // 17.5 wrist + 0.5 slack + 2.5 overlap
    await expect(band.bandSize).toContainText("20.5 cm × 4 cm");

    await band.hours.fill("3");
    await band.minutes.fill("30");
    const download = await band.downloadPdf();
    expect(download.suggestedFilename()).toBe("pace-band-marathon-3-30-00.pdf");
    const pdf = await readFile(await download.path(), "latin1");
    // 12600 s x 10 / 42.195 = 2986 s
    expect(pdf).toContain("(49:46)");
    expect(pdf).toContain("(1:45:00)");
    // Cut line in points: 40 mm x 205 mm
    expect(pdf).toContain("113.386 581.102 re S");
  });

  test("should keep the settings in the URL", async ({ page }) => {
    const band = new PaceBandPage(page);
    await band.goto();
    await page.getByRole("button", { name: "Half", exact: true }).click();
    await expect(page).toHaveURL(/race=half&goal=7200/);
    await page.reload();
    await expect(page.getByRole("button", { name: "Half", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(band.hours).toHaveValue("2");
  });

  test("should not print an impossible goal time", async ({ page }) => {
    const band = new PaceBandPage(page);
    await band.goto();
    await band.hours.fill("1");
    await expect(band.error).toContainText("too fast");
    await expect(band.downloadButton).toBeDisabled();
  });

  test("should fit a small phone without sideways scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    const band = new PaceBandPage(page);
    await band.goto();
    await expect(band.preview()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBe(0);
  });
});
