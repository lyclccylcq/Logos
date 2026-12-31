// Use the former lab files only as regression fixtures for the course explanations.
import { readFileSync } from "node:fs";
import { foundationDocument as lesson } from "../../server/foundations.mjs";
import { javaPrograms } from "./java-programs.mjs";
import { observations } from "../../content/foundations/projects/observations.mjs";
import { projects } from "../../content/foundations/projects/index.mjs";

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
          "../../content/foundations/projects/" + description.name + "/" + path,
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

export function foundationDocument(id) {
  const doc = lesson(id);
  return {
    ...doc,
    programs: javaPrograms(doc.file, doc.markdown),
    project: projectsByLesson.get(doc.file),
  };
}
