import { type Page, type Locator } from "@playwright/test";

type JsonLdNode = {
  "@type": string;
  mainEntity?: { name: string; acceptedAnswer: { text: string } }[];
  step?: { name: string; text: string }[];
};

export class RacePrepPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly pacingHeading: Locator;
  readonly pacingRows: Locator;
  readonly faq: Locator;
  readonly faqQuestions: Locator;
  readonly howTo: Locator;
  readonly howToSteps: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole("heading", { level: 1 });
    this.pacingHeading = page.getByRole("heading", { name: /pacing strategy$/ });
    this.pacingRows = this.pacingHeading.locator("..").getByRole("listitem");
    this.faq = page.getByRole("region", { name: "Frequently asked questions" });
    this.faqQuestions = this.faq.getByRole("heading", { level: 3 });
    this.howTo = page.getByRole("region", { name: /^How to prepare for/ });
    this.howToSteps = this.howTo.getByRole("listitem");
  }

  async goto(slug: string) {
    // Not networkidle: the page opens Firestore, which never goes idle here.
    await this.page.goto(`/race/${slug}`, { waitUntil: "domcontentloaded" });
    await this.howTo.waitFor();
  }

  /** The JSON-LD nodes of one type, across every script on the page. */
  async jsonLd(type: string): Promise<JsonLdNode[]> {
    const scripts = await this.page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    return scripts
      .flatMap((text) => {
        const parsed = JSON.parse(text);
        return (parsed["@graph"] ?? [parsed]) as JsonLdNode[];
      })
      .filter((node) => node["@type"] === type);
  }

  /** Pixels the page scrolls sideways; 0 when nothing overflows. */
  async horizontalOverflow(): Promise<number> {
    return this.page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
  }
}
