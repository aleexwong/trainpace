import posthog from "posthog-js";

export type Calculator =
  | "pace"
  | "vdot"
  | "fuel"
  | "plan"
  | "race_simulator"
  | "elevation";

/**
 * The page the visitor is on, without anything they typed or uploaded. Query
 * strings hold race times (/vdot?d=…&t=…), and an uploaded route puts its name
 * in the path (/elevationfinder/my-morning-run-a1b2c3).
 */
export function calculatorPage(pathname: string): string {
  return /^\/elevation-?finder(\/|$)/.test(pathname) ? "/elevation-finder" : pathname;
}

/**
 * Tells PostHog that a visitor got a result from a calculator by using it.
 * Call it once per press, after the input validates, and not for results that
 * appear by themselves (a shared link, a restored draft).
 *
 * Send only the calculator and the page: signed-in visitors are identified in
 * PostHog, so a race time or weight here would be tied to a person.
 */
export function trackCalculatorUse(calculator: Calculator) {
  const page = calculatorPage(window.location.pathname);
  posthog.capture("calculator_used", {
    calculator,
    page,
    // PostHog adds these to every event from the address bar.
    $current_url: window.location.origin + page,
    $pathname: page,
  });
}
