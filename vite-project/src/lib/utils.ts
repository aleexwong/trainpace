import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Validate a redirect path to prevent open redirect attacks. Browsers read
 * "/\evil.com" and "/<tab>/evil.com" as another host, so resolve the path the
 * way a browser does instead of looking only at how it starts.
 */
export function isValidRedirect(path: string): boolean {
  if (!path.startsWith("/")) return false;
  try {
    const base = "https://redirect.invalid";
    const url = new URL(path, base);
    return url.origin === base && !url.pathname.includes("//");
  } catch {
    return false;
  }
}
