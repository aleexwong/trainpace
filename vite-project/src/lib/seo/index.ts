/**
 * Page config type and id helper for the programmatic SEO pages.
 *
 * JSON-LD generation is in ./schema-generators and page titles are in ./titles;
 * import those directly so neither ends up in a bundle that does not need it.
 */

export type { SeoPageConfig } from './types';
export { BASE_URL, generatePageId } from './types';
