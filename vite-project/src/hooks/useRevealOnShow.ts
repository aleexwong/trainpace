import { useEffect, useRef } from "react";

/**
 * When `shown` flips false → true (a tool swaps its form for results), scroll
 * the returned ref's element to the top of the viewport and move focus to it.
 * On phones the swap otherwise keeps the form's scroll offset, leaving the
 * runner looking at the end of the results or the footer.
 * Give the element `tabIndex={-1}` and a `scroll-mt-*` class for the nav.
 */
export function useRevealOnShow<T extends HTMLElement>(shown: boolean) {
  const ref = useRef<T>(null);
  const wasShown = useRef(shown);

  useEffect(() => {
    if (shown && !wasShown.current && ref.current) {
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      ref.current.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
      ref.current.focus({ preventScroll: true });
    }
    wasShown.current = shown;
  }, [shown]);

  return ref;
}
