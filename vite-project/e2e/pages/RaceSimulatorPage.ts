import { type Page, type Locator } from "@playwright/test";

export class RaceSimulatorPage {
  readonly page: Page;
  readonly splitsTable: Locator;

  constructor(page: Page) {
    this.page = page;
    this.splitsTable = page.getByRole("table").filter({ hasText: "Split pace" });
  }

  async gotoPlan(params: { course: string; goal: string; dist?: "half" | "marathon" }) {
    await this.page.goto(`/simulate?${new URLSearchParams(params)}`, { waitUntil: "domcontentloaded" });
    await this.splitsTable.waitFor();
  }

  splitRow(label: string) {
    return this.splitsTable.getByRole("row").filter({ has: this.page.getByRole("cell", { name: label, exact: true }) });
  }
}
