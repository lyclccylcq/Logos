import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkMath from "remark-math";

export function imageUrl(src, source = {}) {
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
    // The two original HTTP links have reviewed, byte-pinned HTTPS archives.
    if (
      source.repository === "Blankj/AndroidOfferKiller" &&
      /^http:\/\/ww1\.sinaimg\.cn\/large\/(?:b75b8776gy1fulx2ikj15j20ia0o6mxs\.jpg|b75b8776ly1g6prj25wgsg206k0dwaod\.gif)$/.test(
        url.href,
      )
    )
      url.protocol = "https:";
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}
// Presentation conversion only: stored source Markdown remains byte-for-byte intact.
const sourceParser = unified().use(remarkParse).use(remarkMath);
// The single-question reader already shows the question as its page title.
// Keep the document heading and numbered questions in full-article mode.
export function sectionMarkdown(part, fullSource = false) {
  if (!fullSource && part.kind === "handbook" && part.guide) {
    const { title, body, foundationId } = part.guide;
    return [
      "## Logos 讲解 · " + title,
      body,
      "[继续阅读相关基础课](#/library/" + foundationId + ")",
      "---",
      "## 手册原文",
      part.markdown,
    ].join("\n\n");
  }
  if (!fullSource && part.kind === "foundation") {
    const first = part.markdown.match(/^# (.+)\r?\n\s*/);
    if (first && first[1] === part.title)
      return part.markdown.slice(first[0].length);
  }
  if (!fullSource && part.kind === "handbook-question")
    return part.markdown.replace(/^#{2,5} [^\n]+\r?\n\r?\n/, "");
  if (fullSource || part.kind !== "interview") return part.markdown;
  return part.markdown.replace(/^(?:# .+\r?\n\r?\n)?## \d+\. .+\r?\n\r?\n/, "");
}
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
// Now in Android uses three plain HTML tables. Only interpret the limited
// markup of those pinned documents. ReactMarkdown continues to skip raw HTML.
function journeyMarkdown(text) {
  return text
    .replace(/<\/?(?:center|details)>/gi, "")
    .replace(/<\/?summary>/gi, "**")
    .replace(/<\/?kbd>/gi, "`")
    .replace(/<table>([\s\S]*?)<\/table>/gi, (_, table) => {
      const rows = [...table.matchAll(/<tr>([\s\S]*?)<\/tr>/gi)].map(
        ([, row]) =>
          [...row.matchAll(/<td>([\s\S]*?)<\/td>/gi)].map(([, cell]) =>
            cell
              .replace(/<\/?strong>/gi, "")
              .replace(/<\/?code>/gi, "`")
              .replace(
                /<a href="(https:\/\/[^"]+)">([\s\S]*?)<\/a>/gi,
                "[$2]($1)",
              )
              .replace(/<li>/gi, " • ")
              .replace(/<\/?ul>|<\/li>/gi, " ")
              .replace(/(?:<br>\s*)+/gi, " · ")
              .replace(/\|/g, "\\|")
              .replace(/\s+/g, " ")
              .trim(),
          ),
      );
      if (!rows.length) return "";
      rows.splice(
        1,
        0,
        rows[0].map(() => "---"),
      );
      return (
        "\n\n" +
        rows.map((row) => "| " + row.join(" | ") + " |").join("\n") +
        "\n\n"
      );
    });
}

export function readingMarkdown(markdown, source) {
  const normalized = outsideLiterals(markdown, (text) => {
    if (source?.repository === "android/nowinandroid")
      text = journeyMarkdown(text);
    if (source?.repository === "hloong/Android_Interview_Guide")
      text = text
        .replace(/^(#{1,6})(?=[^#\s])/gm, "$1 ")
        .replace(
          /<(readyAsyncCalls|runningAsyncCalls|className)>/g,
          "&lt;$1&gt;",
        );
    return text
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
      .replace(/<\/?(?:em|i)>/gi, "*");
  });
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
export function markdownHeadings(markdown, source) {
  let fence = null;
  const items = [];
  readingMarkdown(markdown, source)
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
