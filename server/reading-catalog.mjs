import base from "../content/reading-library/catalog.json" with { type: "json" };
import linked from "../content/reading-library/linked-catalog.json" with { type: "json" };

export const baseReadingCatalog = base;
export const linkedReadingCatalog = linked;
const sections = [...base.sections, ...linked.sections];
for (const subject of base.subjects) {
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
  sources: [...base.sources, ...linked.sources],
  sections,
  topics: [...base.topics, ...linked.topics],
  series: linked.series,
  coverage: linked.coverage,
};
