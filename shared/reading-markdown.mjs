export function imageUrl(src, source) {
  if (typeof src !== "string") return "";
  const base =
    "https://raw.githubusercontent.com/" +
    source.repository +
    "/" +
    source.commit +
    "/" +
    source.path;
  try {
    const url = new URL(src.replaceAll("&amp;", "&"), base);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}
// Presentation conversion only: stored source Markdown remains byte-for-byte intact.
export function readingMarkdown(markdown) {
  let fence = null;
  return markdown
    .split("\n")
    .map((line) => {
      const boundary = line.match(/^\s*(`{3,}|~{3,})/);
      if (boundary) {
        if (!fence) fence = boundary[1][0];
        else if (boundary[1][0] === fence) fence = null;
        return line;
      }
      if (fence) return line;
      return line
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
    })
    .join("\n");
}
export function headingText(text) {
  return text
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
