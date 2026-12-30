// Firebase Auth error copy shared by the sign-in, register and reset screens.

export const MIN_PASSWORD_LENGTH = 12;
/**
 * For signing in or resetting only. Zod's email() rejects some real addresses
 * (a&b@example.com), which would lock out an account that already exists.
 */
export const EXISTING_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+$/;
export const INVALID_EMAIL_MESSAGE = "Enter a valid email address.";

const SHARED_MESSAGES: Record<string, string> = {
  "auth/invalid-email": INVALID_EMAIL_MESSAGE,
  "auth/user-disabled": "This account has been disabled. Contact support for help.",
  "auth/network-request-failed": "Network error. Check your connection and try again.",
  "auth/too-many-requests": "Too many attempts. Please try again later.",
  "auth/email-already-in-use": "This email is already registered. Try signing in instead.",
  "auth/operation-not-allowed": "Email and password accounts are not enabled. Contact support.",
  "auth/weak-password": `Password is too weak. Use at least ${MIN_PASSWORD_LENGTH} characters.`,
};

// One message for all of these, so sign-in never says whether an account exists.
const BAD_CREDENTIALS = new Set([
  "auth/wrong-password",
  "auth/user-not-found",
  "auth/invalid-credential",
]);

/** `fallback` is used for errors without a message of their own. */
export function getAuthErrorMessage(error: unknown, fallback: string): string {
  const code = (error as { code?: string } | null)?.code ?? "";
  if (BAD_CREDENTIALS.has(code)) return "Invalid email or password. Please try again.";
  return SHARED_MESSAGES[code] ?? fallback;
}
