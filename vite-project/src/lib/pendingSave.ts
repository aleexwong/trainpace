/**
 * Guest "Save to dashboard" handoff for pace and fuel plans.
 *
 * A guest's plan waits in sessionStorage while they sign in or register, then
 * usePendingSave writes it on return. The Firestore doc id is minted here, once,
 * and stored with the plan: every later attempt (StrictMode, a retry, a reload)
 * writes the same doc, so none of them can create a duplicate.
 */
import { collection, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";

export const PENDING_SAVES = {
  pace: {
    storageKey: "pending_pace_plan",
    collection: "user_pace_plans",
    path: "/calculator",
    label: "pace plan",
    gaCategory: "Pace Calculator",
  },
  fuel: {
    storageKey: "pending_fuel_plan",
    collection: "user_fuel_plans",
    path: "/fuel",
    label: "fuel plan",
    gaCategory: "Fuel Planner",
  },
} as const;

export type PendingSaveKind = keyof typeof PENDING_SAVES;

export interface PendingSave {
  id: string;
  /** Document fields, without userId and createdAt (known only at write time). */
  data: Record<string, unknown>;
}

/** Returns false when the browser blocks storage, so the caller can say so. */
export function storePendingSave(kind: PendingSaveKind, data: PendingSave["data"]): boolean {
  const { storageKey, collection: name } = PENDING_SAVES[kind];
  try {
    const pending: PendingSave = { id: doc(collection(db, name)).id, data };
    sessionStorage.setItem(storageKey, JSON.stringify(pending));
    return true;
  } catch {
    return false;
  }
}

export function readPendingSave(kind: PendingSaveKind): PendingSave | null {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(PENDING_SAVES[kind].storageKey) ?? "null");
    return typeof parsed?.id === "string" && parsed.data && typeof parsed.data === "object"
      ? parsed
      : null;
  } catch {
    return null;
  }
}

/** Clears the plan only if it is still the one that was saved. */
export function clearPendingSave(kind: PendingSaveKind, id: string): void {
  if (readPendingSave(kind)?.id === id) {
    sessionStorage.removeItem(PENDING_SAVES[kind].storageKey);
  }
}

/**
 * Where to send the guest. The savePlan flag sits inside returnTo, so every
 * sign-in path (register, email login, Google, password reset) carries it back
 * just by honouring returnTo.
 */
export function pendingSaveSignInUrl(kind: PendingSaveKind): string {
  const returnTo = `${PENDING_SAVES[kind].path}?savePlan=true`;
  return `/register?returnTo=${encodeURIComponent(returnTo)}`;
}
