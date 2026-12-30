import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  rmSync,
  lstatSync,
} from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { projects } from "../content/foundations/projects/index.mjs";
import {
  foundationDocument,
  foundationMetadata,
} from "../server/foundations.mjs";

function workspace(t) {
  const dir = mkdtempSync(join(tmpdir(), "logos-lesson-project-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function run(cmd, args, cwd) {
  const r = spawnSync(cmd, args, {
    cwd,
    encoding: "utf8",
    timeout: 30000,
    env: { ...process.env, PYTHONUTF8: "1", PYTHONDONTWRITEBYTECODE: "1" },
  });
  assert.equal(
    r.status,
    0,
    [cmd, ...args, r.error?.message, r.stderr].join(" "),
  );
  return r.stdout.trim().replaceAll("\r\n", "\n");
}

test("the practice download registry permits only named source files and maps every command to a real lesson", () => {
  const seen = new Set(),
    names = new Set();
  assert.equal(projects.length, 20);
  for (const p of projects) {
    assert.match(p.name, /^notes-[a-z]+$/);
    assert.ok(!names.has(p.name));
    names.add(p.name);
    assert.ok(p.files.includes("README.md") && p.lessons.length);
    assert.equal(new Set(p.files).size, p.files.length);
    for (const file of p.files) {
      assert.ok(
        file.split("/").every((s) => /^[\w-][\w.-]*$/.test(s)),
        file,
      );
      assert.ok(
        /\.(md|java|kt|kts|xml|properties|py|csv|sql|txt|html|yaml|imports)$|^Dockerfile$/.test(
          file,
        ),
        file,
      );
      assert.ok(
        !lstatSync(
          join("content/foundations/projects", p.name, file),
        ).isSymbolicLink(),
      );
    }
    for (const file of [
      ...Object.keys(p.commands || {}),
      ...Object.keys(p.optionalScripts || {}),
    ])
      assert.ok(p.lessons.includes(file), file);
    for (const file of p.lessons) {
      assert.ok(!seen.has(file), file);
      seen.add(file);
      const doc = foundationDocument("read-foundation-" + file);
      const actual = doc.project;
      assert.equal(actual.name, p.name);
      assert.deepEqual(
        actual.files.map((f) => f.path),
        p.files,
      );
      assert.equal(actual.command, p.commands?.[file] || p.command, file);
      assert.deepEqual(actual.optionalScripts, p.optionalScripts?.[file]);
      if (actual.optionalScripts) {
        assert.ok(p.files.includes("requirements.txt"));
        for (const script of actual.optionalScripts)
          assert.ok(p.files.includes(script), script);
      }
      for (const f of actual.files) {
        assert.ok(f.text.trim(), f.path);
        assert.equal(
          f.text,
          readFileSync(
            join("content/foundations/projects", p.name, f.path),
            "utf8",
          ),
        );
      }
    }
  }
  assert.equal(
    foundationMetadata.filter((l) => foundationDocument(l.id).project).length,
    seen.size,
  );
});

test(
  "each downloadable Java program compiles in isolation and prints the exact displayed result",
  { timeout: 240000 },
  (t) => {
    if (spawnSync("javac", ["-version"]).error?.code === "ENOENT")
      return t.skip("javac unavailable");
    const dir = workspace(t);
    let i = 0;
    const names = new Set();
    for (const { id } of foundationMetadata) {
      const doc = foundationDocument(id);
      const programs = doc.programs || [];
      assert.equal(
        programs.length,
        doc.markdown
          .split("\n")
          .filter(
            (l) => l.startsWith("```java") && !l.startsWith("```javascript"),
          ).length,
        id,
      );
      for (const p of programs) {
        assert.ok(!names.has(p.name), p.name);
        names.add(p.name);
        const cwd = join(dir, String(i++));
        mkdirSync(cwd);
        assert.match(p.name, /^[A-Za-z][A-Za-z0-9]*$/);
        assert.ok(doc.markdown.includes(p.source), id);
        writeFileSync(join(cwd, p.name + ".java"), p.code + "\n");
        if (p.setup?.includes("notes.txt"))
          writeFileSync(join(cwd, "notes.txt"), "第一行\n第二行\n");
        run("javac", ["-encoding", "UTF-8", p.name + ".java"], cwd);
        assert.equal(
          run("java", [p.name], cwd),
          p.expected,
          id + " / " + p.name,
        );
      }
    }
    assert.equal(i, 59);
  },
);

test(
  "standard library practice commands and exercise suites run from the published files alone",
  { timeout: 90000 },
  (t) => {
    if (
      spawnSync("python3", [
        "-c",
        "import sys; sys.exit(sys.version_info < (3,11))",
      ]).status !== 0
    )
      return t.skip("Python 3.11+ unavailable");
    const dir = workspace(t);
    const suites = {
      "notes-agent": "test_agent.py",
      "notes-eval": "test_eval.py",
      "notes-algorithms": "test_examples.py",
      "notes-search": "test_search.py",
      "notes-attention": "test_plain.py",
      "notes-db": "migration.py",
    };
    let n = 0;
    for (const p of projects) {
      if (
        !p.command.startsWith("python3 ") ||
        ["notes-redis", "notes-wire"].includes(p.name)
      )
        continue;
      const cwd = join(dir, p.name);
      for (const { path, text } of foundationDocument(
        "read-foundation-" + p.lessons[0],
      ).project.files) {
        const dest = join(cwd, path);
        mkdirSync(dirname(dest), { recursive: true });
        writeFileSync(dest, text);
      }
      const commands = new Set([p.command, ...Object.values(p.commands || {})]);
      if (suites[p.name]) commands.add("python3 " + suites[p.name]);
      for (const command of commands) {
        const [cmd, file, ...args] = command.split(" ");
        assert.equal(cmd, "python3");
        assert.ok(p.files.includes(file), file);
        const out = run(cmd, ["-B", "-S", file, ...args], cwd);
        if (!file.startsWith("test_")) assert.ok(out, p.name + " / " + command);
        if (file === "train.py") {
          assert.match(out, /0 train 1\.0986/);
          assert.match(out, /10 train 0\.1517 unseen 1\.0986/);
        }
        if (file === "migration.py") assert.ok(out.includes("(7, 'A', 0)"));
        if (p.name === "notes-ops" && file === "replicas.py")
          assert.match(out, /unready .*alive 3[\s\S]*ideal copies 4/);
        if (p.name === "notes-ops" && file === "search_lab.py")
          assert.match(out, /candidates 40 hits 20[\s\S]*missing 10/);
        if (p.name === "notes-ops" && file === "lab.py")
          assert.match(out, /replay 0 duplicate[\s\S]*next 3 rows 3/);
        n++;
      }
    }
    assert.ok(n >= 50);
    t.diagnostic(n + " standard library commands");
  },
);
test("the TLS exercise checks both trust and the requested name on an isolated pair", (t) => {
  if (
    spawnSync("openssl", ["version"]).status !== 0 ||
    spawnSync("python3", [
      "-c",
      "import ssl,sys; sys.exit(sys.version_info < (3,11))",
    ]).status !== 0
  )
    return t.skip("Python 3.11+ with ssl and openssl required");
  const cwd = workspace(t);
  const lab = foundationDocument("read-foundation-networks-session").project;
  const script = lab.files.find((f) => f.path === "trust.py");
  writeFileSync(join(cwd, script.path), script.text);
  const lines = run("python3", ["-B", "-S", script.path], cwd).split("\n");
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^rejected notes\.test /);
  assert.match(lines[1], /^rejected other\.test /);
  assert.match(lines[2], /^accepted notes\.test .* reply 7$/);
});

test("the eleven JDK 21 comparisons separate compilation from class launch", (t) => {
  const result = spawnSync("javac", ["-version"], { encoding: "utf8" });
  if (!/javac 21\./.test(result.stdout || ""))
    return t.skip("pinned JDK 21 unavailable");
  const cwd = workspace(t);
  const project = foundationDocument("read-foundation-java-access").project;
  const source = (name) => project.files.find((f) => f.path === name).text;
  writeFileSync(join(cwd, "Checks.java"), source("Checks.java"));
  writeFileSync(join(cwd, "Hidden.java"), source("Hidden.java"));
  run("javac", ["-encoding", "UTF-8", "Checks.java", "Hidden.java"], cwd);
  assert.deepEqual(
    run("java", ["Checks"], cwd).split("\n"),
    Array.from({ length: 11 }, (_, i) => i + 1 + " false true"),
  );
  const failed = spawnSync("java", ["Entry"], { encoding: "utf8", cwd });
  assert.notEqual(failed.status, 0);
  assert.match(failed.stderr, /main/);
  writeFileSync(
    join(cwd, "Hidden.java"),
    source("Hidden.java").replace("private static void", "public static void"),
  );
  run("javac", ["-encoding", "UTF-8", "Hidden.java"], cwd);
  assert.equal(run("java", ["Entry"], cwd), "opened");
});
