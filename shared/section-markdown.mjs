// Shared by the reader and offline tutor. Leave archived source text untouched.
// The single-question reader already shows the question as its page title.
// Keep the document heading and numbered questions in full-article mode.
export function sectionMarkdown(
  part,
  fullSource = false,
  study = false,
  guidePath,
) {
  if (!fullSource && part.kind === "handbook" && part.guide?.definition) {
    const { title, definition, usage, foundationId } = part.guide;
    const target = new URLSearchParams();
    if (part.guide.heading) target.set("focus", part.guide.heading);
    if (part.id) target.set("from", part.id);
    if (study && part.id) {
      target.set("study", "1");
      target.set("via", part.id);
    }
    return [
      "## 概念与用法 · " + title,
      definition,
      "**用法**　" + usage,
      "[继续阅读相关基础课](#/" +
        (guidePath ||
          "library/" + foundationId + (target.size ? "?" + target : "")) +
        ")",
      "---",
      "## 手册原文",
      part.markdown,
    ].join("\n\n");
  }
  if (!fullSource && part.introduction) {
    const { definition, usage } = part.introduction;
    return [
      "**Logos 导读**　" + definition,
      "**用法**　" + usage,
      "---",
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
