import base from "../content/reading-library/catalog.json" with { type: "json" };
import linked from "../content/reading-library/linked-catalog.json" with { type: "json" };
import { learningGuides } from "../content/reading-library/plan.mjs";
import { androidReadingCatalog as android } from "./android-library.mjs";

export const baseReadingCatalog = base;
export const linkedReadingCatalog = linked;
// The private supplement pins the original catalog, including its old Java
// and Git placements. Reclassify copies before computing any reader links.
const guideStages = new Map(
  learningGuides.sourceIds.map((id, index) => [id, index + 1]),
);
const guideTopics = new Set();
const linkedSections = linked.sections.map((section) => {
  const stage = guideStages.get(section.sourceId);
  if (!stage) return section;
  guideTopics.add(section.topicId);
  return {
    ...section,
    subjectId: learningGuides.id,
    stage,
    learningPriority: section.sequence * 10,
  };
});
const linkedSources = linked.sources.map((source) =>
  guideStages.has(source.id)
    ? { ...source, subjectId: learningGuides.id }
    : source,
);
const linkedTopics = linked.topics.map((topic) =>
  guideTopics.has(topic.id)
    ? { ...topic, subjectId: learningGuides.id }
    : topic,
);
const linkedSeries = linked.series.map((series) =>
  series.id === "architecture"
    ? {
        ...series,
        description: "原仓库中的架构案例、技术外链与工程实践。",
        sourceIds: series.sourceIds.filter((id) => !guideStages.has(id)),
      }
    : series,
);
const subjects = [...base.subjects, ...android.subjects, learningGuides];
const sections = [...base.sections, ...linkedSections, ...android.sections];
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
  sources: [...base.sources, ...linkedSources, ...android.sources],
  sections,
  topics: [...base.topics, ...linkedTopics, ...android.topics],
  series: [...linkedSeries, learningGuides, ...android.series],
  coverage: [...linked.coverage, ...android.coverage],
};
