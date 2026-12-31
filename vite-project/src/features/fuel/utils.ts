/**
 * Fuel Planner Utilities
 * Shared utility functions for the fuel feature
 */

import type { AIRecommendation } from "./types";

/**
 * Parse AI response text into structured recommendations
 * Handles both structured (HEADLINE/DETAIL) and freeform formats
 */
export function parseAIRecommendations(text: string): AIRecommendation[] {
  const recommendations: AIRecommendation[] = [];

  // Try structured format first (HEADLINE/DETAIL)
  const blocks = text.split(/HEADLINE:/i).filter((b) => b.trim());

  if (blocks.length > 0 && text.includes("DETAIL")) {
    for (const block of blocks) {
      const parts = block.split(/DETAIL:/i);
      if (parts.length === 2) {
        recommendations.push({
          headline: parts[0].trim(),
          detail: parts[1].trim(),
        });
      }
    }
    return recommendations;
  }

  // Fallback: split paragraphs into headline + detail
  const paragraphs = text
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 20);

  for (const para of paragraphs) {
    const sentences = para.split(/\. /);
    if (sentences.length >= 2) {
      recommendations.push({
        headline: sentences[0] + ".",
        detail: sentences.slice(1).join(". "),
      });
    } else {
      recommendations.push({
        headline: para,
        detail: "",
      });
    }
  }

  return recommendations;
}
