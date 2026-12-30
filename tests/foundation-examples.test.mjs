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

test("Java builds from basic syntax through types and collections to functions, proxies and streams", () => {
  const courses = foundationMetadata.filter((s) => s.subjectId === "java");
  assert.deepEqual(
    courses.slice(0, 32).map((s) => s.file),
    "values numbers operators branches control arrays methods classes objects dispatch access nesting text strings precision types collections list set map queue iteration list-storage hash ordering generics exceptions cleanup resources serialization annotations functions"
      .split(" ")
      .map((name) => "java-" + name),
  );
  assert.deepEqual(
    courses.slice(32).map((s) => s.file),
    [
      "java8-lambda",
      "java8-functions",
      "java-reflection",
      "java-proxy",
      "java8-stream",
      "java8-collectors",
      "java8-optional",
    ],
  );
  assert.deepEqual(courses[0].prerequisites, ["read-foundation-os-files"]);
  for (const item of courses.slice(1)) assert.ok(item.prerequisites.length);
});

test("new prerequisite lessons execute their Python and SQL operations in isolation", () => {
  const python = (file) => run("python3", ["-c", blocks(file, "python")[0]]);
  assert.deepEqual(python("python-objects"), ["1 2 None"]);
  assert.deepEqual(python("python-tasks"), ["7"]);
  const sql = blocks("database-sql", "sql")[0];
  const query = [
    "import sqlite3, sys",
    "db = sqlite3.connect(':memory:')",
    "for statement in sys.argv[1].splitlines():",
    "    result = db.execute(statement)",
    "print(result.fetchone()[0])",
  ].join("\n");
  assert.deepEqual(run("python3", ["-c", query, sql]), ["A"]);
});

test("single-head attention example masks the future and matches the hand calculations", () => {
  const [source] = blocks("llm-transformer", "python");
  const lines = run("python3", [
    "-c",
    source + "\nprint(round(attend(1, [1, 0, 0], [2, 6, 1200], 2), 3))",
  ]);
  assert.deepEqual(lines, ["2.0", "3.076", "3.491", "3.076"]);
});

test("math and search snippets demonstrate real inputs, results and boundaries", () => {
  const python = (lesson, checks = "") =>
    run("python3", ["-c", blocks(lesson, "python")[0] + "\n" + checks]);
  assert.deepEqual(python("llm-probability"), ["[0.269, 0.731]"]);
  assert.deepEqual(
    python("llm-math", "print(round(cosine([1, 0], [1, 1]), 4))").slice(-1),
    ["0.7071"],
  );
  assert.deepEqual(
    python(
      "coding-complexity",
      [
        "print(binary_search([2, 4, 6, 8], 6))",
        "print(binary_search([], 3))",
        "print(binary_search([7], 7))",
        "print(binary_search([7, 7], 8))",
      ].join("\n"),
    ),
    ["2", "-1", "0", "-1"],
  );
});

const operations = {
  "java-list": ["add", "get", "set", "remove", "contains", "clear"],
  "java-set": ["add", "contains", "remove"],
  "java-map": ["put", "get", "getOrDefault", "containsKey", "remove"],
  "java-list-storage": [
    "addFirst",
    "addLast",
    "peekFirst",
    "peekLast",
    "pollFirst",
    "pollLast",
  ],
  "java-queue": ["offer", "peek", "poll"],
};

function collectionExample(file) {
  const { markdown } = foundationDocument("read-foundation-" + file);
  const [init] = blocks(file, "java");
  assert.match(init, /^\w+<.+> \w+ = new \w+<>\(\);$/, file);
  const imports = [...markdown.matchAll(/`(java\.util\.\w+)`/g)].map(
    ([, name]) => "import " + name + ";",
  );
  const variable = init.split(" = ")[0].split(" ").at(-1);
  const calls = [init];
  const expected = [];
  const rows = markdown.split("\n").filter((line) => line.startsWith("| `"));
  for (const row of rows) {
    const match = row.match(
      /^\| `([^`]+)` \| (?:`([^`]+)`|无) \| `([^`]+)` \|$/,
    );
    assert.ok(match, file + " / " + row);
    const [, call, result, state] = match;
    assert.ok(call.startsWith(variable + "."), call);
    if (result === undefined) {
      calls.push(call + ";");
    } else {
      calls.push("System.out.println(" + call + ");");
      expected.push(result);
    }
    calls.push("System.out.println(" + variable + ");");
    expected.push(state);
  }
  for (const method of [...operations[file], "size", "isEmpty"])
    assert.ok(
      rows.some((row) => row.includes("." + method + "(")),
      file + " / " + method,
    );
  return ["snippet", calls.join("\n"), expected.join("\n"), imports];
}

test("collection operations follow initialization and distinguish inspecting from removing", () => {
  for (const file of Object.keys(operations)) {
    const { markdown } = foundationDocument("read-foundation-" + file);
    assert.match(
      markdown,
      /## 基本原理[\s\S]+## 初始化[\s\S]+```java\n[\s\S]+## 常用操作/,
    );
    collectionExample(file);
  }
  const queue = foundationDocument("read-foundation-java-queue").markdown;
  assert.match(queue, /先进先出|FIFO/);
  assert.match(queue, /Queue<Integer> q = new ArrayDeque<>\(\);/);
  assert.match(queue, /q\.peek\(\)` \| `10` \| `\[10, 20\]`/);
  assert.match(queue, /q\.poll\(\)` \| `10` \| `\[20\]`/);
  for (const method of ["peek", "poll"])
    assert.ok(queue.includes("q." + method + "()` | `null` | `[]`"));
  assert.doesNotMatch(queue, /public class|static void main|打包|小票/);
});

test("Java 8 snippets and every collection table row match the documented output and state", (t) => {
  const version = spawnSync("javac", ["-version"], { encoding: "utf8" });
  if (version.status !== 0) return t.skip("javac unavailable");
  const dir = mkdtempSync(join(tmpdir(), "logos-snippets-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, "notes.txt"), "第一行\n第二行");
  const checks = [];
  for (const { id, file, subjectId } of foundationMetadata) {
    const { markdown } = foundationDocument(id);
    const snippets = [
      ...markdown.matchAll(
        /^```java (snippet|program)\n([\s\S]+?)\n```\n\n([^\n]+)/gm,
      ),
    ];
    assert.equal(
      snippets.length,
      markdown.match(/^```java (?:snippet|program)/gm)?.length ?? 0,
      id,
    );
    const examples = snippets.map(([, format, source, line]) => {
      const expected = line.match(/^输出 `([^`\n]+)`。/);
      assert.ok(expected, id + "\n" + source);
      const imports = Array.from(
        line.matchAll(/`(java\.[a-z.]+\.\*)`/g),
        ([, name]) => "import " + name + ";",
      );
      return [format, source, expected[1], imports];
    });
    if (operations[file]) examples.push(collectionExample(file));
    if (file === "concurrency-wait") {
      examples.push([
        "snippet",
        [
          blocks(file, "java")[0],
          "Signal s = new Signal();",
          "Thread t = new Thread(s::signal);",
          "t.start();",
          "s.await();",
          "t.join();",
          'System.out.println("ready");',
        ].join("\n"),
        "ready",
        [],
      ]);
    }
    if (subjectId === "java") assert.ok(examples.length, id);
    assert.equal(
      examples.length,
      markdown.match(/^```java\b/gm)?.length ?? 0,
      id,
    );
    for (const [format, source, expected, imports] of examples) {
      const name =
        format === "program"
          ? source.match(/^class (\w+)/m)?.[1]
          : "Example" + checks.length;
      assert.ok(name && !checks.some((check) => check.name === name), id);
      const code =
        format === "program"
          ? source
          : [
              "class " + name + " {",
              "public static void main(String[] args) throws Exception {",
              source,
              "}}",
            ].join("\n");
      writeFileSync(join(dir, name + ".java"), [...imports, code].join("\n"));
      checks.push({ name, expected, id, source });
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
