import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkMath from "remark-math";

export function imageUrl(src, source) {
  if (typeof src !== "string") return "";
  const base =
    source.commit && source.path
      ? "https://raw.githubusercontent.com/" +
        source.repository +
        "/" +
        source.commit +
        "/" +
        source.path
      : source.url;
  try {
    const url = new URL(src.replaceAll("&amp;", "&"), base);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}
// Presentation conversion only: stored source Markdown remains byte-for-byte intact.
const sourceParser = unified().use(remarkParse).use(remarkMath);
const literalTypes = new Set(["code", "inlineCode", "math", "inlineMath"]);
function outsideLiterals(markdown, transform) {
  const ranges = [];
  function collect(node) {
    if (literalTypes.has(node.type)) {
      ranges.push([node.position.start.offset, node.position.end.offset]);
      return;
    }
    for (const child of node.children || []) collect(child);
  }
  collect(sourceParser.parse(markdown));
  let cursor = 0,
    output = "";
  for (const [start, end] of ranges.sort((a, b) => a[0] - b[0])) {
    output +=
      transform(markdown.slice(cursor, start)) + markdown.slice(start, end);
    cursor = end;
  }
  return output + transform(markdown.slice(cursor));
}
export function readingMarkdown(markdown) {
  const normalized = outsideLiterals(markdown, (text) =>
    text
      .replace(/<img\b[^>]*>/gi, (tag) => {
        const src = tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
        const alt =
          tag.match(/\balt\s*=\s*["']([^"']*)["']/i)?.[1] || "原文示意图";
        return src
          ? "![" +
              alt.replace(/[\[\]]/g, "") +
              "](<" +
              src.replace(/[<>]/g, "") +
              ">)"
          : "";
      })
      .replace(/<br\s*\/?\s*>/gi, "\n")
      .replace(/<\/?(?:div|p|span|font)\b[^>]*>/gi, "")
      .replace(/<\/?(?:strong|b)>/gi, "**")
      .replace(/<\/?(?:em|i)>/gi, "*"),
  );
  // CommonMark treats bare Java type parameters as HTML. Escape them only in
  // prose; code spans, indented/fenced code and formulas must stay literal.
  return outsideLiterals(normalized, (text) =>
    text.replace(
      /<([A-Z][A-Za-z0-9_$]*(?:\s*,\s*[A-Za-z0-9_$?]+)*)>/g,
      "&lt;$1&gt;",
    ),
  );
}
export function headingText(text) {
  return text
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&")
    .replace(/!?(?:\[([^\]]+)\])\([^)]*\)/g, "$1")
    .replace(/[`*$]/g, "")
    .trim();
}
export function headingSlug(text) {
  return headingText(text)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");
}
export function markdownHeadings(markdown) {
  let fence = null;
  const items = [];
  readingMarkdown(markdown)
    .split("\n")
    .forEach((line, index) => {
      const boundary = line.match(/^\s*(`{3,}|~{3,})/);
      if (boundary) {
        if (!fence) fence = boundary[1][0];
        else if (boundary[1][0] === fence) fence = null;
        return;
      }
      const match = !fence && line.match(/^(#{1,3})\s+(.+?)\s*#*$/);
      if (match)
        items.push({
          line: index + 1,
          level: match[1].length,
          text: headingText(match[2]),
        });
    });
  return items;
}
