import { type Page, type Locator } from "@playwright/test";

export class PaceBandPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly hours: Locator;
  readonly minutes: Locator;
  readonly wristSlider: Locator;
  readonly wristSize: Locator;
  readonly bandSize: Locator;
  readonly downloadButton: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole("heading", { level: 1, name: "Pace Band" });
    this.hours = page.getByLabel("h", { exact: true });
    this.minutes = page.getByLabel("min", { exact: true });
    this.wristSlider = page.getByRole("slider", { name: "Wrist size" });
    this.wristSize = page.getByTestId("wrist-size");
    this.bandSize = page.getByTestId("band-size");
    this.downloadButton = page.getByRole("button", { name: "Download PDF" });
    this.error = page.getByRole("alert");
  }

  async goto(query = "") {
    await this.page.goto(`/pace-band${query}`, { waitUntil: "domcontentloaded" });
    await this.heading.waitFor();
  }

  /** The canvas, or the flat band when the browser has no WebGL. */
  preview() {
    return this.page.getByRole("img", { name: /pace band/i });
  }

  async downloadPdf() {
    const download = this.page.waitForEvent("download");
    await this.downloadButton.click();
    return download;
  }
}
