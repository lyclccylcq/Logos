import { subjectPath } from "../shared/study.mjs";
import { readingTrack } from "../shared/reading-tracks.mjs";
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
      topicTitle: "概念入门与示例推演",
      characters: markdown.length,
      readingMinutes: Math.max(4, Math.ceil(markdown.length / 250)),
      sha256: createHash("sha256").update(markdown).digest("hex"),
    };
    return [
      item.id,
      {
        ...meta,
        markdown,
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
  ({ markdown, source, ...meta }) => meta,
);
export const foundationDocument = (id) => documents.get(id) || null;

export function curriculumWithFoundations(catalog) {
  const links = new Map();
  for (const subject of catalog.subjects) {
    const items = subjectPath(subject, foundationMetadata, catalog.sections);
    for (const path of Object.values(Object.groupBy(items, readingTrack))) {
      let sequence = 0;
      path.forEach((item, index) => {
        links.set(item.id, {
          ...(item.kind === "foundation" ? {} : { sequence: ++sequence }),
          previousId: path[index - 1]?.id || null,
          nextId: path[index + 1]?.id || null,
        });
      });
    }
  }
  return {
    ...catalog,
    sections: catalog.sections.map((item) => ({
      ...item,
      ...links.get(item.id),
    })),
    foundations: foundationMetadata.map((item, index) => ({
      ...item,
      sequence: index + 1,
      ...links.get(item.id),
    })),
  };
}
