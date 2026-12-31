import { Fragment, type ReactNode } from "react";
import { useParams } from "react-router-dom";

/**
 * React Router keeps a screen mounted when only its URL param changes, so its
 * state (loaded data, form inputs) would carry over to the next race or guide.
 * This remounts it instead.
 */
export function RemountOnParam({ name, children }: { name: string; children: ReactNode }) {
  const value = useParams()[name];
  return <Fragment key={value}>{children}</Fragment>;
}
