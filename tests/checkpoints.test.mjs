import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import {
  foundationDocument,
  foundationMetadata,
} from "../server/foundations.mjs";
import {
  initializeReadingLibrary,
  readingStore,
} from "../server/reading-library.mjs";
import { guidedPaths } from "../shared/learning-paths.mjs";
import { checkpoints } from "../content/foundations/checkpoints.mjs";
import {
  markdownHeadings,
  sectionMarkdown,
} from "../shared/reading-markdown.mjs";
import { mountClient } from "./helpers/client.mjs";

test("paper help keeps answers folded, resolves both heading IDs and leaves an optional project available", async (t) => {
  const { ui, find } = await mountClient(
    t,
    `
    import { FirstPass } from "./client/reading/LessonPractice.jsx";
    import PracticeProject from "./client/reading/PracticeProject.jsx";
    export const render=(exercise,project,folded)=>flushSync(()=>root.render(<>
      <FirstPass exercise={exercise} toc={[
        {text:exercise.first,id:"intro"},
        {text:exercise.later,id:"follow"}
      ]} />
      <PracticeProject project={project} folded={folded} />
    </>));
  `,
  );
  const { firstPass, project } = foundationDocument(
    "read-foundation-kafka-log",
  );
  ui.render(firstPass, project, true);
  const box = find(".lesson-first-pass");
  assert.equal(box.hasAttribute("open"), false);
  assert.ok(box.textContent.includes(firstPass.question));
  const answer = box.querySelector("details");
  assert.equal(answer.hasAttribute("open"), false);
  assert.ok(answer.textContent.includes(firstPass.answer));
  for (const [id, title] of [
    ["intro", firstPass.first],
    ["follow", firstPass.later],
  ]) {
    const button = box.querySelector('[aria-controls="' + id + '"]');
    assert.ok(button.textContent.includes(title));
  }
  assert.ok(
    find("details.lesson-project > summary").textContent.includes("下载"),
  );
  assert.ok(find(".lesson-project button").textContent.includes(project.name));
  ui.render(firstPass, project, false);
  assert.ok(
    find("aside.lesson-project strong").textContent.includes(project.title),
  );
});

test("every stage ends with a new prediction and reason pair, anchored to the teaching text", () => {
  const ends = guidedPaths.flatMap((p) => p.stages.map((s) => s.ids.at(-1)));
  assert.equal(ends.length, 32);
  for (const id of ends) assert.ok(foundationDocument(id)?.checkpoint, id);
  const seen = new Set(),
    hints = new Set(),
    subjects = new Set();
  for (const [file, item] of Object.entries(checkpoints)) {
    const d = foundationDocument("read-foundation-" + file);
    assert.deepEqual(d.checkpoint, item);
    assert.notEqual(d.transfer[0], item.scenario);
    assert.notEqual(d.example[0], item.scenario);
    assert.ok(!seen.has(item.scenario) && item.scenario.length > 15, file);
    seen.add(item.scenario);
    subjects.add(d.subjectId);
    const targets = markdownHeadings(sectionMarkdown(d), d.source);
    assert.equal(
      targets.filter((t) => t.text === item.heading).length,
      1,
      file,
    );
    for (const block of [item.result, item.reason]) {
      assert.equal(block.length, 3, file);
      assert.equal(new Set(block.map(([answer]) => answer)).size, 3, file);
      assert.equal(block.filter(([, , correct]) => correct).length, 1, file);
      for (const [answer, feedback, correct] of block) {
        assert.equal(typeof correct, "boolean");
        assert.ok(
          answer.trim() && feedback.length >= 8 && !hints.has(feedback),
          file + " / " + feedback,
        );
        hints.add(feedback);
      }
    }
  }
  assert.equal(seen.size, 53);
  assert.deepEqual(
    subjects,
    new Set(foundationMetadata.map((d) => d.subjectId)),
  );
});

test("checkpoints can be found without putting answer keys in the catalog or marking a lesson read", (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  initializeReadingLibrary(db, {
    bundlePath: "",
    linkedPath: "",
    handbookPath: "",
    androidImagesPath: "",
  });
  const store = readingStore(db);
  for (const row of store.catalog().foundations) {
    assert.equal(row.checkpoint, undefined);
    const item = store.section(row.id).checkpoint;
    if (!item) continue;
    for (const phrase of [item.title, item.scenario]) {
      const matches = store.search(phrase, row.subjectId, "lesson");
      assert.ok(
        matches.some((m) => m.id === row.id),
        row.id,
      );
      assert.ok(matches.every((m) => !m.checkpoint));
      assert.equal(store.search(phrase, row.subjectId, "bank").length, 0);
    }
  }
  assert.deepEqual(store.catalog().progress, []);
});

test("feedback stays local and explains a wrong choice without showing the full solution or the second step", async (t) => {
  const { ui, find, window } = await mountClient(
    t,
    `
    import Checkpoint from "./client/reading/Checkpoint.jsx";
    export const render=(task)=>flushSync(()=>root.render(<Checkpoint checkpoint={task} toc={[{id:"step",text:task.heading}]} />));
  `,
  );
  const old = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => {};
  t.after(() => {
    if (old === undefined) delete globalThis.requestAnimationFrame;
    else globalThis.requestAnimationFrame = old;
  });
  const task = checkpoints["java-hash"];
  ui.render(task);
  const text = () => window.document.body.textContent;
  const submit = () => find(".checkpoint-submit");
  const pick = (block, ok) => {
    const index = block.findIndex(([, , v]) => v === ok);
    const input = window.document.querySelectorAll("input")[index];
    input.checked = true;
    ui.click(input);
    assert.ok(!submit().disabled);
    ui.click(submit());
    return block[index][1];
  };
  assert.ok(submit().disabled);
  assert.ok(!text().includes(task.why));
  const wrong = pick(task.result, false);
  assert.ok(find("[role=status]").textContent.includes(wrong));
  assert.ok(!text().includes(task.why));
  const first = pick(task.result, true);
  assert.ok(!text().includes(first));
  assert.ok(text().includes(task.why));
  const miss = pick(task.reason, false);
  assert.ok(text().includes(miss));
  const second = pick(task.reason, true);
  assert.ok(
    text().includes(first) &&
      text().includes(second) &&
      text().includes("看过提示后完成"),
  );
  ui.click(find(".checkpoint-reset"));
  assert.ok(submit().disabled && !text().includes(task.why));
  pick(task.result, true);
  pick(task.reason, true);
  assert.ok(text().includes("两步都一次答对"));
});
