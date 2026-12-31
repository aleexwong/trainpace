import type { ChallengeRating } from "@/types/elevation";

/** Hardest first. */
export const DIFFICULTY_ORDER: ChallengeRating[] = [
  "brutal",
  "hard",
  "moderate",
  "easy",
];

// Class names are written out in full so Tailwind finds them.
export const DIFFICULTY_STYLES: Record<
  ChallengeRating,
  { label: string; bar: string; badge: string }
> = {
  brutal: { label: "Brutal", bar: "bg-red-600", badge: "bg-red-100 text-red-800" },
  hard: { label: "Hard", bar: "bg-orange-500", badge: "bg-orange-100 text-orange-800" },
  moderate: { label: "Moderate", bar: "bg-yellow-400", badge: "bg-yellow-100 text-yellow-800" },
  easy: { label: "Easy", bar: "bg-green-500", badge: "bg-green-100 text-green-800" },
};
