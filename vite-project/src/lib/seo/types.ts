/**
 * Types and URL helpers shared by the programmatic SEO pages.
 */

// =============================================================================
// Core SEO Types
// =============================================================================

export type SeoToolType = 'pace' | 'fuel' | 'elevation' | 'race' | 'blog' | 'plan';

export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface SeoHowToStep {
  name: string;
  text: string;
  url?: string;
  image?: string;
}

export interface SeoHowTo {
  name: string;
  description: string;
  totalTime?: string; // ISO 8601 duration (e.g., "PT5M")
  tool?: string;
  steps: SeoHowToStep[];
}

export interface SeoCta {
  href: string;
  label: string;
}

// =============================================================================
// Page Configuration
// =============================================================================

export interface SeoPageConfig {
  // Identity
  id: string; // Unique identifier for the page
  slug: string;
  path: string;
  tool: SeoToolType;

  // Content
  title: string;
  description: string;
  h1: string;
  intro: string;
  bullets: string[];

  // CTA
  cta: SeoCta;

  // Optional structured content
  faq?: SeoFaqItem[];
  howTo?: SeoHowTo;

  // Tool-specific pre-fill data
  initialInputs?: Record<string, string | number | boolean>;

  // Related content (for internal linking)
  relatedPageIds?: string[];

  // Preview route key (for races with course data)
  previewRouteKey?: string;

  // SEO metadata
  canonicalUrl?: string; // Override auto-generated canonical

  // Timestamps
  datePublished?: string;
  dateModified?: string;
}

// =============================================================================
// Breadcrumbs
// =============================================================================

export interface BreadcrumbItem {
  name: string;
  url: string;
}

// =============================================================================
// Schema.org Types
// =============================================================================

export interface SchemaWebPage {
  '@context': 'https://schema.org';
  '@type': 'WebPage';
  name: string;
  description: string;
  url: string;
  isPartOf?: {
    '@type': 'WebSite';
    name: string;
    url: string;
  };
  breadcrumb?: SchemaBreadcrumbList;
  mainEntity?: unknown;
  datePublished?: string;
  dateModified?: string;
}

export interface SchemaBreadcrumbList {
  '@context': 'https://schema.org';
  '@type': 'BreadcrumbList';
  itemListElement: Array<{
    '@type': 'ListItem';
    position: number;
    name: string;
    item: string;
  }>;
}

export interface SchemaFAQPage {
  '@context': 'https://schema.org';
  '@type': 'FAQPage';
  mainEntity: Array<{
    '@type': 'Question';
    name: string;
    acceptedAnswer: {
      '@type': 'Answer';
      text: string;
    };
  }>;
}

export interface SchemaHowTo {
  '@context': 'https://schema.org';
  '@type': 'HowTo';
  name: string;
  description: string;
  totalTime?: string;
  tool?: {
    '@type': 'HowToTool';
    name: string;
  };
  step: Array<{
    '@type': 'HowToStep';
    position: number;
    name: string;
    text: string;
    url?: string;
    image?: string;
  }>;
}

// Union type for all schema types
export type SchemaJsonLd =
  | SchemaWebPage
  | SchemaBreadcrumbList
  | SchemaFAQPage
  | SchemaHowTo;

// Graph of multiple schemas
export interface SchemaGraph {
  '@context': 'https://schema.org';
  '@graph': SchemaJsonLd[];
}

// =============================================================================
// Export Helpers
// =============================================================================

// The one canonical origin: the bare apex, never www. vercel.json redirects www
// here, and every canonical, og:url, JSON-LD id and sitemap entry must agree
// with it or Google splits ranking signals across two hosts.
export const BASE_URL = 'https://trainpace.com';

export function withBaseUrl(path: string): string {
  return `${BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function generatePageId(tool: SeoToolType, slug: string): string {
  return `${tool}:${slug}`;
}
