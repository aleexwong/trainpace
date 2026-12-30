import { createElement, type ReactNode } from "react";
import type { Components } from "react-markdown";
import { slugifyHeading, type TocHeading } from "./utils";

// Recursively pull plain text out of rendered markdown nodes (for heading ids)
function nodeToText(children: ReactNode): string {
  if (children == null) return "";
  if (typeof children === "string" || typeof children === "number")
    return String(children);
  if (Array.isArray(children)) return children.map(nodeToText).join("");
  if (typeof children === "object" && "props" in children) {
    return nodeToText((children as { props: { children?: ReactNode } }).props.children);
  }
  return "";
}

/**
 * h2/h3 renderers that take each id from the table of contents entry on the
 * same source line, so the two cannot differ. `headings` must come from the
 * same markdown string that is rendered.
 */
export function headingComponents(headings: TocHeading[]): Components {
  const ids = new Map(headings.map((h) => [h.line, h.id]));
  const heading =
    (tag: "h2" | "h3"): Components["h2"] =>
    ({ node, children }) =>
      createElement(
        tag,
        {
          id:
            ids.get(node?.position?.start.line ?? 0) ??
            slugifyHeading(nodeToText(children)),
        },
        children
      );
  return { h2: heading("h2"), h3: heading("h3") };
}
