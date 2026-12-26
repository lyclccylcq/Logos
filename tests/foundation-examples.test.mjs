import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  foundationDocument,
  foundationMetadata,
} from "../server/foundations.mjs";

function blocks(lesson, language) {
  const { markdown } = foundationDocument("read-foundation-" + lesson);
  const pattern = new RegExp("```" + language + "\\n([\\s\\S]+?)\\n```", "g");
  return [...markdown.matchAll(pattern)].map((match) => match[1]);
}

function run(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    timeout: 20000,
  });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
  return result.stdout.trim().split(/\r?\n/);
}

test("Java fundamentals build on each other before the Java 8 lessons", () => {
  const courses = foundationMetadata.filter((s) => s.subjectId === "java");
  assert.deepEqual(
    courses.slice(0, 26).map((s) => s.file),
    "values numbers operators branches control arrays methods classes objects dispatch text collections list set map queue iteration list-storage hash generics exceptions resources serialization reflection proxy functions"
      .split(" ")
      .map((name) => "java-" + name),
  );
  assert.equal(courses.length, 31);
  for (const item of courses.slice(1)) assert.ok(item.prerequisites.length);
});

test("every introductory Java lesson provides a runnable Java 8 example with checked output", (t) => {
  const version = spawnSync("javac", ["-version"], { encoding: "utf8" });
  if (version.status !== 0) return t.skip("javac unavailable");
  const dir = mkdtempSync(join(tmpdir(), "logos-bookshop-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const programs = {
    values: ["36"],
    numbers: ["6.0", "6.5", "3250", "32元50分"],
    operators: ["0", "true", "true", "false"],
    branches: ["600"],
    control: [
      "1 1200 1200",
      "2 1200 2400",
      "3 600 3000",
      "4 1200 4200",
      "5 1200 5400",
      "6 600 6000",
    ],
    arrays: ["[1200, 800, 1500, 900]", "[1200, 800, 750, 900]", "3650"],
    methods: ["3650", "750"],
    classes: ["甲 3 2750", "乙 1 800", "2"],
    objects: ["100", "17"],
    dispatch: ["4400", "3650", "member", "pricing"],
    text: ["空岛 1200", "空岛 待补价"],
    collections: ["[A17, B04, A17]", "3"],
    list: ["A17", "[A17, B04]", "[B04, A17]"],
    set: ["A17 true", "B04 true", "A17 false", "2", "false"],
    map: ["2", "2", "1"],
    queue: ["A17", "A17", "2", "B04", "A17", "null"],
    iteration: ["A17", "B04", "A17", "[B04]"],
    "list-storage": ["[A17, C09, B04, A17]", "[A17, C09, B04, A17]"],
    hash: ["2", "11", "20"],
    generics: ["海边", "800", "2000"],
    exceptions: ["2 金额格式错误", "3 负金额", "4 2000"],
    resources: ["2"],
    serialization: ["13", "A17 2"],
    proxy: ["1200", "before cents", "after cents", "1200"],
    reflection: ["1200", "空岛", "未知列"],
    functions: ["[4, 8]", "[6, 8]"],
  };
  writeFileSync(join(dir, "notes.txt"), "空岛\n\n海边");
  const outputs = new Map();
  for (const [lesson, expected] of Object.entries(programs)) {
    const source = blocks("java-" + lesson, "java").find((s) =>
      s.includes("public class"),
    );
    const name = source.match(/public class (\w+)/)[1];
    writeFileSync(join(dir, name + ".java"), source);
    outputs.set(name, expected);
  }
  assert.equal(outputs.size, 26);
  const target = /javac 1\.8/.test(version.stdout + version.stderr)
    ? ["-source", "8", "-target", "8"]
    : ["--release", "8"];
  run(
    "javac",
    [
      ...target,
      "-encoding",
      "UTF-8",
      ...Array.from(outputs.keys(), (n) => n + ".java"),
    ],
    dir,
  );
  for (const [name, lines] of outputs)
    assert.deepEqual(
      run("java", ["-Dfile.encoding=UTF-8", "-cp", dir, name], dir),
      lines,
      name,
    );
});

test("single-head attention example masks the future and matches the hand calculations", () => {
  const [source] = blocks("llm-transformer", "python");
  const lines = run("python3", [
    "-c",
    source + "\nprint(round(attend(1, [1, 0, 0], [2, 6, 1200], 2), 3))",
  ]);
  assert.deepEqual(lines, ["2.0", "3.076", "3.491", "3.076"]);
});

test("every teaching section starts with an independent case before applying it", () => {
  let sections = 0,
    count = 0;
  for (const { id } of foundationMetadata) {
    const { markdown } = foundationDocument(id);
    const [, ...parts] = markdown.split("## 自检与推演")[0].split(/^## /m);
    assert.ok(parts.length, id);
    for (const part of parts) {
      const [title, ...lines] = part.split("\n");
      const context = id + " / " + title;
      const text = lines.join("\n").trim();
      const bridge = text.search(/^\*\*回到.+?\*\*/m);
      assert.ok(bridge > 0, context);
      const cases = text.slice(0, bridge);
      assert.match(cases, /^\*\*小案例 · /, context);
      assert.doesNotMatch(
        cases,
        /上例|上一[节课]|回看前文|如上所示|第一课算过/,
        context,
      );
      assert.doesNotMatch(text.slice(bridge), /^\*\*小案例 · /m, context);
      count += cases.match(/^\*\*小案例 · /gm).length;
      sections++;
    }
  }
  assert.ok(sections >= 295 && count >= sections);
});

test("string operations are shown separately before the receipt program", () => {
  const { markdown } = foundationDocument("read-foundation-java-text");
  const local = markdown
    .split("## String 的不可变性与 StringBuilder")[1]
    .split("## 逐行读取")[0];
  const cases = local.split("**回到小票**")[0].split("**小案例 · ").slice(1);
  assert.equal(cases.length, 3);
  assert.match(
    cases[0],
    /name\.trim\(\);[\s\S]*输出 `\[ 小林 \]`[\s\S]*输出 `\[小林\]`/,
  );
  assert.match(cases[1], /word\.append[\s\S]*输出 `早安`/);
  assert.match(cases[2], /route\.toString[\s\S]*输出 `A AB`/);
  assert.ok(markdown.indexOf(local) < markdown.indexOf("public class Labels"));
});

test("Java fragments compile in isolation and print their documented results", (t) => {
  const version = spawnSync("javac", ["-version"], { encoding: "utf8" });
  if (version.status !== 0) return t.skip("javac unavailable");
  const dir = mkdtempSync(join(tmpdir(), "logos-snippets-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const checks = [];
  for (const { id, subjectId } of foundationMetadata) {
    const { markdown } = foundationDocument(id);
    const snippets = [
      ...markdown.matchAll(/^```java snippet\n([\s\S]+?)\n```\n\n([^\n]+)/gm),
    ];
    assert.equal(
      snippets.length,
      markdown.match(/^```java snippet/gm)?.length ?? 0,
      id,
    );
    if (subjectId === "java") assert.ok(snippets.length, id);
    for (const [, source, line] of snippets) {
      const expected = line.match(/^输出 `([^`\n]+)`。/);
      assert.ok(expected, id + "\n" + source);
      const imports = Array.from(
        line.matchAll(/`(java\.[a-z.]+\.\*)`/g),
        ([, name]) => "import " + name + ";",
      );
      const name = "Example" + checks.length;
      writeFileSync(
        join(dir, name + ".java"),
        [
          ...imports,
          "class " + name + " {",
          "public static void main(String[] args) throws Exception {",
          source,
          "}}",
        ].join("\n"),
      );
      checks.push({ name, expected: expected[1], id, source });
    }
  }
  // One javac and JVM invocation, with separate scopes and imports per example.
  writeFileSync(
    join(dir, "Samples.java"),
    [
      "public class Samples {",
      "public static void main(String[] args) throws Exception {",
      ...checks.map(
        ({ name }) => name + '.main(args); System.out.println("\\n---");',
      ),
      "}}",
    ].join("\n"),
  );
  const flags = /javac 1\.8/.test(version.stdout + version.stderr)
    ? ["-source", "8", "-target", "8"]
    : ["--release", "8"];
  run(
    "javac",
    [
      ...flags,
      "-encoding",
      "UTF-8",
      "Samples.java",
      ...checks.map(({ name }) => name + ".java"),
    ],
    dir,
  );
  const output = run(
    "java",
    ["-Dfile.encoding=UTF-8", "-cp", dir, "Samples"],
    dir,
  )
    .join("\n")
    .split(/\n---(?:\n|$)/);
  assert.equal(output.pop(), "");
  assert.equal(output.length, checks.length);
  checks.forEach(({ expected, id, source }, i) =>
    assert.equal(output[i].replace(/\n$/, ""), expected, id + "\n" + source),
  );
  t.diagnostic(checks.length + " independent Java examples");
});
