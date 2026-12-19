import { useEffect, useState } from "react";
import { quoteLimit } from "../../shared/teacher.mjs";

const general = { kind: "general", target: "", title: "自由提问" };
export function useLesson(route, reading, stats) {
  const { id } = route;
  const page = route.page === "bank" ? "library" : route.page;
  const sections =
    page === "library" && id && reading?.id === id ? reading.sections : null;
  const [current, setCurrent] = useState(null);
  const [selection, setSelection] = useState("");
  useEffect(() => {
    setSelection("");
    if (!id || !["library", "practice"].includes(page)) return;
    const parts =
      sections?.map((part) => ({
        part,
        node: document.getElementById("section-" + part.id),
      })) || [];
    function follow() {
      if (parts.length < 2 || !window.getSelection()?.isCollapsed) return;
      const visible = parts.find(
        ({ node }) =>
          node?.getBoundingClientRect().bottom > window.innerHeight * 0.3,
      );
      setCurrent((visible || parts.at(-1)).part);
    }
    function select() {
      const range = window.getSelection();
      const start = range?.anchorNode?.parentElement;
      const container = start?.closest(
        ".reading-original-section, .knowledge-article, .question-prompt, .feedback",
      );
      const text =
        container && container.contains(range.focusNode)
          ? range.toString().trim()
          : "";
      if (text) {
        const selected = parts.find(({ node }) => node === container);
        if (selected) setCurrent(selected.part);
      }
      setSelection(text.slice(0, quoteLimit + 1));
    }
    follow();
    document.addEventListener("selectionchange", select);
    if (parts.length > 1)
      window.addEventListener("scroll", follow, { passive: true });
    return () => {
      document.removeEventListener("selectionchange", select);
      window.removeEventListener("scroll", follow);
    };
  }, [page, id, sections]);
  if (page === "library" && id) {
    const point = stats.index.points.get(id);
    if (point)
      return [{ kind: "point", target: id, title: point.title }, selection];
    const part = sections?.includes(current) ? current : sections?.[0];
    return [
      part && { kind: "section", target: part.id, title: part.title },
      selection,
    ];
  }
  if (page === "practice" && id) {
    const question = stats.index.questions.get(id);
    return [
      question && { kind: "practice", target: id, title: question.text },
      selection,
    ];
  }
  return [general, ""];
}
