import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate } from "node:timers/promises";
import { mountClient } from "./helpers/client.mjs";
import { combinedReadingCatalog } from "../server/reading-catalog.mjs";
import { contributionSubjects } from "../shared/contributions.mjs";
import { readingSubject } from "../shared/reading-entry.mjs";

test("a later query aborts its predecessor and only displays results for the active subject", async (t) => {
  const requests = [];
  const { ui, until } = await mountClient(
    t,
    `
    import { useReadingSearch } from "./client/reading/useReadingSearch.js";
    let view;
    function Search({text, subject}) {
      view = useReadingSearch(text, subject, 1);
      return null;
    }
    export const read = () => view;
    export const render = (text,subject) => flushSync(() => root.render(<Search text={text} subject={subject} />));
  `,
    (path, { signal }) =>
      new Promise((resolve) => requests.push({ path, signal, resolve })),
  );
  ui.render(" map + ", "java");
  await until(() => requests[0]);
  const query = new URL(requests[0].path, "http://localhost").searchParams;
  assert.equal(query.get("q"), "map +");
  assert.equal(query.get("subject"), "java");
  ui.render("map +", "android");
  await until(() => requests[1]);
  assert.ok(requests[0].signal.aborted);
  requests[1].resolve(Response.json([{ id: "new" }]));
  await until(() => ui.read().results);
  requests[0].resolve(Response.json([{ id: "old" }]));
  await setImmediate();
  assert.deepEqual(ui.read().results, [{ id: "new" }]);
  ui.render("   ");
  assert.equal(ui.read().results, null);
  assert.equal(ui.read().searching, false);
  ui.render("nothing");
  await until(() => requests[2]);
  requests[2].resolve(Response.json({ message: "offline" }, { status: 503 }));
  await until(() => ui.read().error);
  assert.equal(ui.read().error, "offline");
  ui.render("");
  assert.equal(ui.read().error, "");
});

test("the manuscript and review selectors use actual stage IDs, and a busy action stays disabled", async (t) => {
  const { ui, find } = await mountClient(
    t,
    `
    import ClassificationFields from "./client/contributions/ClassificationFields.jsx";
    import { Button } from "./client/ui.jsx";
    export const render = (subjects) => flushSync(() => root.render(<>
      {["知识分类","知识领域"].map(label =>
        <ClassificationFields key={label} label={label} subjects={subjects} subjectId="android" stage={12} onStage={()=>{}} onSubject={()=>{}} />
      )}
      <Button busy disabled={false}>发布到共享库</Button>
    </>));
  `,
  );
  const subjects = contributionSubjects(combinedReadingCatalog);
  ui.render(subjects);
  const options = Array.from(document.querySelectorAll('option[value="12"]'));
  assert.equal(options.length, 2);
  const final = subjects.find((s) => s.id === "android").stages.at(-1);
  for (const option of options)
    assert.equal(option.textContent, "12 · " + final.title);
  assert.ok(find("button").disabled);
});

test("legacy practice domains open their matching reading subjects", () => {
  assert.equal(readingSubject("engineering"), "git");
  assert.equal(readingSubject("messaging"), "kafka");
  assert.equal(readingSubject("ai"), "llm");
  assert.equal(readingSubject("android"), "android");
});
