import { Fragment, type ReactNode } from "react";
import { useLocation } from "react-router-dom";

/**
 * Remounts a screen each time the runner navigates to it, even from itself.
 * An upload changes the address bar without telling React Router, so without
 * this the Elevation Finder menu link would keep the uploaded route on screen.
 */
export function RemountOnVisit({ children }: { children: ReactNode }) {
  return <Fragment key={useLocation().key}>{children}</Fragment>;
}
