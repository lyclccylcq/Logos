import { readingChapter } from "../content/reading-library/chapters.mjs";
import { withRevision } from "../content/reading-library/revisions.mjs";
import { lessonExamples } from "../content/foundations/examples.mjs";
import { isSupplement, readingTrack } from "../shared/reading-tracks.mjs";
import { subjectPath } from "../shared/study.mjs";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { foundationPlan } from "../content/foundations/index.mjs";

const documents = new Map(
  foundationPlan.map((item) => {
    const markdown = readFileSync(
      new URL("../content/foundations/" + item.file + ".md", import.meta.url),
      "utf8",
    );
    const title = markdown.match(/^# (.+)/)?.[1];
    if (!title) throw new Error("Foundation has no title: " + item.id);
    const meta = {
      ...item,
      title,
      kind: "foundation",
      stage: item.stages[0],
      chapter: readingChapter({ kind: "foundation", file: item.file }),
      characters: markdown.length,
      readingMinutes: Math.max(
        1,
        Math.ceil(markdown.split("## 延伸核对")[0].length / 250),
      ),
      sha256: createHash("sha256").update(markdown).digest("hex"),
    };
    return [
      item.id,
      {
        ...meta,
        markdown,
        example: lessonExamples[item.file],
        source: {
          id: item.id,
          kind: "foundation",
          repository: "Logos · 基础教学",
          url:
            "https://github.com/lyclccylcq/Logos/blob/main/content/foundations/" +
            item.file +
            ".md",
        },
      },
    ];
  }),
);

export const foundationMetadata = [...documents.values()].map(
  ({ markdown, source, example, ...meta }) => meta,
);
export const foundationDocument = (id) => documents.get(id) || null;

export function curriculumWithFoundations(catalog, available) {
  const sources = new Map(catalog.sources.map((source) => [source.id, source]));
  const sections = catalog.sections.map((item) => {
    const track = readingTrack(item, sources.get(item.sourceId));
    return {
      ...withRevision(item),
      track,
      chapter: isSupplement(item)
        ? "延伸阅读"
        : readingChapter({ ...item, track }),
      previousId: null,
      nextId: null,
    };
  });
  const readable = available
    ? sections.filter((item) => available.has(item.sourceId))
    : sections;
  // Some subjects are introduced by an optional handbook or a contribution.
  // Do not expose a course without its subject in search, export or the plan.
  const subjects = new Set(catalog.subjects.map((subject) => subject.id));
  const active = foundationMetadata.filter((item) =>
    subjects.has(item.subjectId),
  );
  const links = new Map();
  for (const subject of catalog.subjects) {
    for (const bank of [false, true]) {
      const path = subjectPath(subject, active, readable, bank);
      path.forEach((item, index) =>
        links.set(item.id, {
          previousId: path[index - 1]?.id || null,
          nextId: path[index + 1]?.id || null,
          position: index + 1,
        }),
      );
    }
  }
  return {
    ...catalog,
    sections: sections.map((item) => ({ ...item, ...links.get(item.id) })),
    foundations: active.map((item, index) => ({
      ...item,
      track: "lesson",
      sequence: index + 1,
      ...links.get(item.id),
    })),
  };
}
