import type { SeoPageConfig } from "@/lib/seo/types";
import { getSeoUrl } from "./seoPages";

interface LandingTool {
  /** Breadcrumb label and path of the tool the page belongs to. */
  name: string;
  path: string;
  /** Tool named in the HowTo. Without it, the HowTo lists only its steps. */
  howToTool?: string;
}

/** Structured data for a tool's landing page: page, breadcrumb, how-to and FAQ. */
export function landingJsonLd(page: SeoPageConfig, tool: LandingTool) {
  const graph: unknown[] = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: page.title,
      description: page.description,
      url: getSeoUrl(page.path),
      isPartOf: { "@type": "WebSite", name: "TrainPace", url: "https://trainpace.com/" },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "TrainPace", item: "https://trainpace.com/" },
        { "@type": "ListItem", position: 2, name: tool.name, item: getSeoUrl(tool.path) },
        { "@type": "ListItem", position: 3, name: page.h1, item: getSeoUrl(page.path) },
      ],
    },
  ];

  if (page.howTo) {
    graph.push({
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: page.howTo.name,
      description: page.howTo.description,
      ...(tool.howToTool && {
        totalTime: "PT1M",
        tool: { "@type": "HowToTool", name: tool.howToTool },
      }),
      step: page.howTo.steps.map((step, i) => ({
        "@type": "HowToStep",
        position: i + 1,
        name: step.name,
        text: step.text,
      })),
    });
  }

  if (page.faq?.length) {
    graph.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: page.faq.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    });
  }

  return { "@context": "https://schema.org", "@graph": graph };
}
