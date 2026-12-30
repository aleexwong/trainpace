import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { describe, expect, it } from "vitest";
import blogData from "../../data/blog-posts.json";
import { headingComponents } from "./headingComponents";
import { extractHeadings, stripLeadingH1 } from "./utils";

/** Ids of the rendered h2/h3 elements, in order. */
function renderedIds(markdown: string): string[] {
  const html = renderToStaticMarkup(
    createElement(ReactMarkdown, {
      remarkPlugins: [remarkGfm],
      components: headingComponents(extractHeadings(markdown)),
      children: markdown,
    })
  );
  return [...html.matchAll(/<h[23] id="([^"]*)"/g)].map((m) => m[1]);
}

describe("blog heading ids", () => {
  it("links the table of contents to headings with inline markdown", () => {
    const markdown = [
      "## Run _fast_ today",
      "## **Bold** and `max_hr` with [a link](/plan)",
      "### snake_case stays",
      "## Run fast today",
    ].join("\n\n");
    const headings = extractHeadings(markdown);

    expect(headings.map((h) => h.text)).toEqual([
      "Run fast today",
      "Bold and max_hr with a link",
      "snake_case stays",
      "Run fast today",
    ]);
    expect(headings.map((h) => h.id)).toEqual([
      "run-fast-today",
      "bold-and-max_hr-with-a-link",
      "snake_case-stays",
      "run-fast-today-1",
    ]);
    expect(renderedIds(markdown)).toEqual(headings.map((h) => h.id));
  });

  it.each(blogData.posts.map((p) => [p.slug, p.content]))(
    "matches every table of contents id in %s",
    (_, content) => {
      const markdown = stripLeadingH1(content);
      expect(renderedIds(markdown)).toEqual(extractHeadings(markdown).map((h) => h.id));
    }
  );
});
