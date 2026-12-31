import { createElement } from "react";
import type { Components } from "react-markdown";
import type { TocHeading } from "./utils";

/**
 * h2/h3 renderers that take each id from the table of contents entry on the
 * same source line, so the two cannot differ. `headings` must come from the
 * same markdown string that is rendered. A heading with no entry (one inside a
 * quote or list) gets no id, so it cannot take the id of a listed heading.
 */
export function headingComponents(headings: TocHeading[]): Components {
  const ids = new Map(headings.map((h) => [h.line, h.id]));
  const heading =
    (tag: "h2" | "h3"): Components["h2"] =>
    ({ node, children }) =>
      createElement(
        tag,
        { id: ids.get(node?.position?.start.line ?? 0) },
        children
      );
  return { h2: heading("h2"), h3: heading("h3") };
}
