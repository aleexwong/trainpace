import { type Page, type Locator } from "@playwright/test";

export class PaceBandPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly race: Locator;
  readonly hours: Locator;
  readonly minutes: Locator;
  readonly seconds: Locator;
  readonly split: Locator;
  readonly wristSlider: Locator;
  readonly wristSize: Locator;
  readonly bandSize: Locator;
  readonly rightWrist: Locator;
  readonly printButton: Locator;
  readonly saveButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole("heading", { level: 1, name: "Pace Band" });
    this.race = page.getByLabel("Race", { exact: true });
    this.hours = page.getByLabel("Goal hours");
    this.minutes = page.getByLabel("Goal minutes");
    this.seconds = page.getByLabel("Goal seconds");
    this.split = page.getByLabel("Splits", { exact: true });
    this.wristSlider = page.getByRole("slider", { name: "Wrist size" });
    this.wristSize = page.getByTestId("wrist-size");
    this.bandSize = page.getByTestId("band-size");
    this.rightWrist = page.getByRole("button", { name: "Right", exact: true });
    this.saveButton = page.getByRole("button", { name: "Save PDF" });
    this.printButton = page.getByRole("button", { name: /^Print/ });
  }

  async goto(query = "") {
    await this.page.goto(`/pace-band${query}`, { waitUntil: "domcontentloaded" });
    await this.heading.waitFor();
  }

  /** The 3D wrist, or the flat band when the browser has no WebGL. */
  preview() {
    return this.page.getByRole("img", { name: /pace band/i });
  }
}
