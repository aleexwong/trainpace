import { type Page, type Locator } from "@playwright/test";

/** The strip of split times that "Print pace band" sends to the printer. */
export class PaceBand {
  readonly page: Page;
  readonly band: Locator;
  readonly rows: Locator;
  readonly printButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.band = page.locator("#pace-band");
    this.rows = this.band.locator("tbody tr");
    this.printButton = page.getByRole("button", { name: "Print pace band" });
  }

  /** Call before goto. Keeps the print dialog closed, so the band stays on the page. */
  async stubPrintDialog() {
    await this.page.addInitScript(() => {
      window.print = () => undefined;
    });
  }

  async print() {
    await this.printButton.click();
    await this.page.emulateMedia({ media: "print" });
  }

  /** What the browser does when the runner closes the print dialog. */
  async closePrintDialog() {
    await this.page.emulateMedia({ media: "screen" });
    await this.page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  }
}
