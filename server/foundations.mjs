import { readingChapter } from "../content/reading-library/chapters.mjs";
import { withRevision } from "../content/reading-library/revisions.mjs";
import { lessonExamples } from "../content/foundations/examples.mjs";
import { transferTasks } from "../content/foundations/transfer.mjs";
import { firstPass } from "../content/foundations/first-pass.mjs";
import { readingStops } from "../content/foundations/reading-stops.mjs";
import { checkpoints } from "../content/foundations/checkpoints.mjs";
import { javaPrograms } from "./lesson-practice.mjs";
import { isSupplement, readingTrack } from "../shared/reading-tracks.mjs";
import { subjectPath } from "../shared/study.mjs";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { foundationPlan } from "../content/foundations/index.mjs";
import { teachingSubjects } from "../content/foundations/subjects.mjs";
import { observations } from "../content/foundations/projects/observations.mjs";
import { projects } from "../content/foundations/projects/index.mjs";

const projectsByLesson = new Map();
for (const {
  lessons,
  files,
  commands = {},
  setupByLesson = {},
  optionalScripts = {},
  ...description
} of projects) {
  const project = {
    ...description,
    files: files.map((path) => ({
      path,
      text: readFileSync(
        new URL(
          "../content/foundations/projects/" + description.name + "/" + path,
          import.meta.url,
        ),
        "utf8",
      ),
    })),
  };
  for (const file of lessons) {
    if (projectsByLesson.has(file))
      throw new Error("Duplicate lesson project: " + file);
    projectsByLesson.set(file, {
      ...project,
      command: commands[file] || project.command,
      setup: setupByLesson[file] || project.setup,
      observe: observations[file],
      optionalScripts: optionalScripts[file],
    });
  }
}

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
        transfer: transferTasks[item.file],
        firstPass: firstPass[item.file],
        stops: readingStops[item.file],
        checkpoint: checkpoints[item.file],
        programs: javaPrograms(item.file, markdown),
        project: projectsByLesson.get(item.file),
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
  ({
    markdown,
    source,
    example,
    transfer,
    firstPass,
    stops,
    checkpoint,
    programs,
    project,
    ...meta
  }) => meta,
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
  const subjects = teachingSubjects(catalog.subjects);
  const active = foundationMetadata;
  const links = new Map();
  for (const subject of subjects) {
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
    subjects,
    sections: sections.map((item) => ({ ...item, ...links.get(item.id) })),
    foundations: active.map((item, index) => ({
      ...item,
      track: "lesson",
      sequence: index + 1,
      ...links.get(item.id),
    })),
  };
}
