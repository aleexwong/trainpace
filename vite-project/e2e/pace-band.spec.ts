import { readFile } from "node:fs/promises";
import { test, expect, devices } from "@playwright/test";
import { PaceBandPage } from "./pages/PaceBandPage";

test.describe("Pace band", () => {
  test("should save the right splits at the right size", async ({ page }) => {
    const band = new PaceBandPage(page);
    await band.goto("?race=marathon&goal=14400&every=5km&wrist=170");
    await expect(band.preview()).toBeVisible();

    // One arrow key press is 0.5 cm.
    await band.wristSlider.press("ArrowRight");
    await expect(band.wristSize).toHaveText("17.5 cm (6.9 in)");
    // 17.5 wrist + 0.5 slack + 2.5 overlap
    await expect(band.bandSize).toHaveText("Band 20.5 × 4 cm");

    await band.hours.selectOption("3");
    await band.minutes.selectOption("30");
    const saved = page.waitForEvent("download");
    await band.saveButton.click();
    const download = await saved;
    expect(download.suggestedFilename()).toBe("pace-band-marathon-3-30-00.pdf");
    const pdf = await readFile(await download.path(), "latin1");
    // 12600 s x 10 / 42.195 = 2986 s
    expect(pdf).toContain("(49:46)");
    expect(pdf).toContain("(1:45:00)");
    // Cut line in points: 40 mm x 205 mm
    expect(pdf).toContain("113.386 581.102 re S");
  });

  test("should remember the settings for the next visit", async ({ page }) => {
    const band = new PaceBandPage(page);
    await band.goto();
    await band.race.selectOption("half");
    await expect(page).toHaveURL(/race=half&goal=7200/);
    await band.goto();
    await expect(band.race).toHaveValue("half");
    await expect(band.hours).toHaveValue("2");
  });

  test("should show the band on the other wrist and remember it", async ({ page }) => {
    const band = new PaceBandPage(page);
    await band.goto();
    await expect(band.preview()).toHaveAccessibleName(/left wrist/);
    await band.rightWrist.click();
    await expect(band.preview()).toHaveAccessibleName(/right wrist/);
    await band.goto();
    await expect(band.rightWrist).toHaveAttribute("aria-pressed", "true");
  });

  test("should save a change at once and not pull the runner back", async ({ page }) => {
    const band = new PaceBandPage(page);
    await band.goto();
    await band.minutes.selectOption("20");
    await band.race.selectOption("10k");
    // Hold the next page back until the delayed URL write would have run.
    await page.route(/pages\/FAQ\.tsx/, async (route) => {
      await new Promise((done) => setTimeout(done, 1000));
      await route.continue();
    });
    await page.getByRole("contentinfo").getByRole("link", { name: "FAQ" }).click();
    await expect(page.getByRole("heading", { level: 1, name: /FAQ|Questions/i })).toBeVisible();
    await expect(page).toHaveURL(/\/faq$/);

    // A tracking tag is not a setting.
    await band.goto("?utm_source=test");
    await expect(band.race).toHaveValue("10k");
  });

  test("should keep each race's goal when switching", async ({ page }) => {
    const band = new PaceBandPage(page);
    await band.goto("?race=marathon&goal=12465");
    await band.race.selectOption("half");
    await band.race.selectOption("marathon");
    await expect(band.hours).toHaveValue("3");
    await expect(band.minutes).toHaveValue("27");
    await expect(band.seconds).toHaveValue("45");
  });

  test("should only offer possible goal times", async ({ page }) => {
    const band = new PaceBandPage(page);
    await band.goto("?race=10k&goal=3600");
    await band.hours.selectOption("0");
    // 0 min is not a 10K time, so it moves to the nearest one that is.
    await expect(band.minutes).toHaveValue("25");
  });

  test("should set the goal to the second and change how often times show", async ({ page }) => {
    const band = new PaceBandPage(page);
    await band.goto("?race=marathon&goal=14400&every=10km");
    await band.minutes.selectOption("59");
    await band.hours.selectOption("3");
    await band.seconds.selectOption("30");
    await band.split.selectOption("Every 5 miles");
    await expect(page).toHaveURL(/goal=14370&every=5mi/);
    // A 10K has no 10 km split, so that choice is gone.
    await band.split.selectOption("Every 10 km");
    await band.race.selectOption("10k");
    await expect(band.split).toHaveValue("km");
  });
});

test.describe("Pace band on a phone", () => {
  const { viewport, userAgent, isMobile, hasTouch } = devices["Pixel 7"];
  test.use({ viewport, userAgent, isMobile, hasTouch });

  test("should open the share sheet with the PDF", async ({ page }) => {
    await page.addInitScript(() => {
      navigator.canShare = () => true;
      navigator.share = async (data) => {
        document.title = `${data?.files?.[0].type} ${data?.files?.[0].name}`;
      };
    });
    const band = new PaceBandPage(page);
    await band.goto("?race=marathon&goal=14400");
    await band.printButton.tap();
    await expect(page).toHaveTitle("application/pdf pace-band-marathon-4-00-00.pdf");

    // Save skips the share sheet.
    const saved = page.waitForEvent("download");
    await band.saveButton.tap();
    expect((await saved).suggestedFilename()).toBe("pace-band-marathon-4-00-00.pdf");
  });

  test("should scroll, not resize the band, when a swipe starts on the slider", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 664 });
    const band = new PaceBandPage(page);
    await band.goto("?wrist=170");
    const box = (await page.getByTestId("wrist-slider").boundingBox())!;
    const x = box.x + 40;
    const y = box.y + box.height / 2;
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", at?: number) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints: at === undefined ? [] : [{ x, y: at }] });
    await touch("touchStart", y);
    for (let i = 1; i <= 10; i++) await touch("touchMove", y - i * 20);
    await touch("touchEnd");
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
    await expect(band.wristSize).toContainText("17 cm");
  });

  test("should fit on one screen without scrolling", async ({ page }) => {
    const band = new PaceBandPage(page);
    // iPhone 13 in Safari with the toolbars showing, then a small phone.
    await page.setViewportSize({ width: 390, height: 664 });
    await band.goto();
    await expect(band.preview()).toBeVisible();
    await expect(band.printButton).toBeInViewport({ ratio: 1 });

    await page.setViewportSize({ width: 320, height: 568 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBe(0);
  });
});
