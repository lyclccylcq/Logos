import base from "../content/reading-library/catalog.json" with { type: "json" };
import linked from "../content/reading-library/linked-catalog.json" with { type: "json" };
import { androidReadingCatalog as android } from "./android-library.mjs";

export const baseReadingCatalog = base;
export const linkedReadingCatalog = linked;
const subjects = [...base.subjects, ...android.subjects];
const sections = [...base.sections, ...linked.sections, ...android.sections];
for (const subject of subjects) {
  const rows = sections
    .filter((item) => item.subjectId === subject.id)
    .sort(
      (a, b) =>
        a.stage - b.stage ||
        (a.learningPriority ?? a.sequence * 10) -
          (b.learningPriority ?? b.sequence * 10),
    );
  rows.forEach((item, index) => {
    // Never mutate pinned source metadata used to verify the original bundle.
    const next = {
      ...item,
      sequence: index + 1,
      previousId: rows[index - 1]?.id || null,
      nextId: rows[index + 1]?.id || null,
    };
    sections[sections.indexOf(item)] = next;
  });
}
export const combinedReadingCatalog = {
  ...base,
  subjects,
  sources: [...base.sources, ...linked.sources, ...android.sources],
  sections,
  topics: [...base.topics, ...linked.topics, ...android.topics],
  series: [...linked.series, ...android.series],
  coverage: [...linked.coverage, ...android.coverage],
};
