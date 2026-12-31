/**
 * Schema.org JSON-LD for the programmatic SEO pages, used by prerender.jsx.
 */

import type {
  SeoPageConfig,
  SeoFaqItem,
  SeoHowTo,
  BreadcrumbItem,
  SchemaWebPage,
  SchemaBreadcrumbList,
  SchemaFAQPage,
  SchemaHowTo,
  SchemaGraph,
  SchemaJsonLd,
  SeoToolType,
} from './types';
import { BASE_URL, withBaseUrl } from './types';

// =============================================================================
// Page-Level Schemas
// =============================================================================

function generateWebPageSchema(
  page: SeoPageConfig
): SchemaWebPage {
  const schema: SchemaWebPage = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: page.title.replace(' | TrainPace', ''),
    description: page.description,
    url: page.canonicalUrl || withBaseUrl(page.path),
    isPartOf: {
      '@type': 'WebSite',
      name: 'TrainPace',
      url: BASE_URL,
    },
  };

  if (page.datePublished) {
    schema.datePublished = page.datePublished;
  }
  if (page.dateModified) {
    schema.dateModified = page.dateModified;
  }

  return schema;
}

function generateBreadcrumbSchema(
  items: BreadcrumbItem[]
): SchemaBreadcrumbList {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem' as const,
      position: idx + 1,
      name: item.name,
      item: item.url.startsWith('http') ? item.url : withBaseUrl(item.url),
    })),
  };
}

function generateFAQSchema(faqItems: SeoFaqItem[]): SchemaFAQPage {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map((faq) => ({
      '@type': 'Question' as const,
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer' as const,
        text: faq.answer,
      },
    })),
  };
}

function generateHowToSchema(
  howTo: SeoHowTo,
  toolName = 'TrainPace'
): SchemaHowTo {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: howTo.name,
    description: howTo.description,
    totalTime: howTo.totalTime || 'PT2M',
    tool: {
      '@type': 'HowToTool',
      name: howTo.tool || toolName,
    },
    step: howTo.steps.map((step, idx) => ({
      '@type': 'HowToStep' as const,
      position: idx + 1,
      name: step.name,
      text: step.text,
      ...(step.url && { url: step.url }),
      ...(step.image && { image: step.image }),
    })),
  };
}

// =============================================================================
// Breadcrumb Generators by Tool Type
// =============================================================================

const TOOL_BREADCRUMB_CONFIG: Record<
  SeoToolType,
  { name: string; path: string }
> = {
  pace: { name: 'Pace Calculator', path: '/calculator' },
  fuel: { name: 'Fuel Planner', path: '/fuel' },
  elevation: { name: 'Elevation Finder', path: '/elevation-finder' },
  race: { name: 'Race Prep', path: '/race' },
  blog: { name: 'Blog', path: '/blog' },
  plan: { name: 'Training Plan', path: '/plan' },
};

function generateBreadcrumbsForPage(
  page: SeoPageConfig
): BreadcrumbItem[] {
  const breadcrumbs: BreadcrumbItem[] = [
    { name: 'TrainPace', url: '/' },
  ];

  const toolConfig = TOOL_BREADCRUMB_CONFIG[page.tool];
  if (toolConfig) {
    breadcrumbs.push({
      name: toolConfig.name,
      url: toolConfig.path,
    });
  }

  // Add current page
  breadcrumbs.push({
    name: page.h1,
    url: page.path,
  });

  return breadcrumbs;
}

// =============================================================================
// Complete Schema Graph Generator
// =============================================================================

export function generateSchemaGraph(page: SeoPageConfig): SchemaGraph {
  const schemas: SchemaJsonLd[] = [];

  // Generate breadcrumbs
  const breadcrumbs = generateBreadcrumbsForPage(page);
  schemas.push(generateBreadcrumbSchema(breadcrumbs));

  // Add WebPage schema
  schemas.push(generateWebPageSchema(page));

  // Add FAQ schema if page has FAQs
  if (page.faq && page.faq.length > 0) {
    schemas.push(generateFAQSchema(page.faq));
  }

  // Add HowTo schema if page has how-to content
  if (page.howTo) {
    const toolName =
      page.tool === 'pace'
        ? 'TrainPace Pace Calculator'
        : page.tool === 'fuel'
          ? 'TrainPace Fuel Planner'
          : page.tool === 'elevation'
            ? 'TrainPace Elevation Finder'
            : 'TrainPace';
    schemas.push(generateHowToSchema(page.howTo, toolName));
  }

  return {
    '@context': 'https://schema.org',
    '@graph': schemas,
  };
}
