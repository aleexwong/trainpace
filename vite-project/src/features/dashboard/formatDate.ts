import type { Timestamp } from "firebase/firestore";

/** The date a saved item was created, in the runner's locale. */
export function formatCreatedAt(timestamp: Timestamp | null | undefined): string {
  if (!timestamp) return "Unknown";
  try {
    return timestamp.toDate().toLocaleDateString();
  } catch {
    return "Unknown";
  }
}
