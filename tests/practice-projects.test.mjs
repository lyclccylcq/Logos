import { foundationDocument } from "./helpers/lesson-examples.mjs";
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
import { observations } from "../content/foundations/projects/observations.mjs";
import { projects } from "../content/foundations/projects/index.mjs";
import { foundationMetadata } from "../server/foundations.mjs";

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

test("the archived example registry permits only named source files and maps every command to a real lesson", () => {
  const seen = new Set(),
    names = new Set();
  assert.equal(projects.length, 24);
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
        /\.(md|java|kt|kts|aidl|xml|properties|py|csv|sql|txt|html|yaml|imports)$|^Dockerfile(?:\.dockerignore)?$/.test(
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
      ...Object.keys(p.setupByLesson || {}),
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
      assert.equal(actual.setup, p.setupByLesson?.[file] || p.setup, file);
      assert.ok(!actual.setupByLesson, file);
      assert.equal(actual.observe, observations[file], file);
      assert.ok(
        actual.observe.length >= 14 && actual.observe.length <= 72,
        file,
      );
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
  assert.deepEqual(seen, new Set(Object.keys(observations)));
  assert.equal(seen.size, new Set(Object.values(observations)).size);
});

test(
  "each reference Java program compiles in isolation and prints the exact displayed result",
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
    assert.equal(i, 61);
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
      if (p.name === "notes-agent") commands.add("python3 history_lab.py");
      if (p.name === "notes-python") commands.add("python3 jobs.py");
      // The blocking server is started and stopped by its own HTTP test below.
      if (p.name === "notes-ops") commands.delete("python3 service.py");
      for (const command of commands) {
        const [cmd, file, ...args] = command.split(" ");
        assert.equal(cmd, "python3");
        assert.ok(p.files.includes(file), file);
        const out = run(cmd, ["-B", "-S", file, ...args], cwd);
        if (!file.startsWith("test_")) assert.ok(out, p.name + " / " + command);
        if (file === "data_lab.py" && p.name === "notes-ai") {
          assert.ok(out.includes("train 3 hold 1"));
          assert.ok(
            out.endsWith(
              "agree 4 / 5 review [4]\nweek1 hard 2/10 expected 90%\nweek2 hard 6/10 expected 70%",
            ),
          );
        }
        if (p.name === "notes-serving" && file === "batch.py")
          assert.ok(
            out.endsWith(
              "second 11 done waiting declined (10, 0, 0)\nend (110, 0, 10)",
            ),
          );
        if (p.name === "notes-serving" && file === "sync.py") {
          assert.ok(out.includes("ranks 2 state [32, 24.0, 20.0, 16.0]"));
          assert.ok(out.endsWith("start 4 need [5, 6, 7, 8] missing pairs 16"));
        }
        if (file === "transfer.py" && p.name === "notes-frontier")
          assert.deepEqual(
            Array.from(out.matchAll(/hits (\d+) \/ 4/g), (m) => Number(m[1])),
            [0, 0, 2, 4],
          );
        if (file === "experts.py") {
          assert.match(out, /loads \[4, 3, 1, 0\] peak\/mean 2\.0/);
          assert.ok(
            out.endsWith(
              "selected normalization 4.0 original weights 3.4\ntop-1 aux 0.01 0.018",
            ),
          );
        }
        if (file === "lengths.py" && p.name === "notes-frontier")
          assert.match(out, /position 7 half scale 3\.5 match ends 3\.0/);
        if (file === "metric_lab.py")
          assert.equal(
            out,
            [
              "initial 1/1 1/2 2/3 0",
              "repeated 2/2 1/2 1/3 0",
              "fixed 2/2 2/2 3/3 0",
              "forbidden 2/3 2/2 2/3 1",
              "refusal N/A N/A 1/1 0",
              "changed [2, 3]",
            ].join("\n"),
          );
        if (file === "breaker.py")
          assert.equal(
            out,
            "0 failed None\n1 ok None\n2 failed None\n3 open 8\n4 blocked 8\n8 reopened 13\n12 blocked 13\n13 recovered None\n14 ok None",
          );
        if (file === "window.py")
          assert.ok(out.endsWith("history budgets [135, 75, 're-plan']"));
        if (file === "recover.py")
          assert.ok(out.endsWith("cycle stopped ['A', 'B', 'C'] A"));
        if (file === "catalog.py" && p.name === "notes-agent")
          assert.match(
            out,
            /limit 3 \[1, 2, 3\] target False definition budget 360\nlimit 4 \[1, 2, 3, 4\] target True definition budget 480/,
          );
        if (file === "history_lab.py")
          assert.equal(
            out,
            "recent ['read', 'verify']\nsaved 1 中文\nreopen [] 1 中文\nisolated 3\ntwo copies saved conflict 2 English\ndeleted late conflict 3 None",
          );
        if (file === "decisions.py") {
          assert.match(
            foundationDocument("read-foundation-agents-planning").markdown,
            /八条中只有第一条符合/,
          );
          assert.equal(
            out,
            "substring True\nchecked [True, False, False, False, False, False, False, False]\nold ['check', 'use-old']\nnew ['check', 'read-new', 'verify-new'] done\nlimit ['check', 'read-new'] unfinished",
          );
        }
        if (file === "receipts.py") {
          assert.match(
            out,
            /q1 document \('A', 2, '周日', '18:00'\)\nq2 empty None\nq3 unavailable None\nq4 denied None\nq5 invalid None/,
          );
          assert.equal(out.match(/^stopped /gm)?.length, 3);
        }
        if (file === "route.py" && p.name === "notes-agent")
          assert.match(out, /vectors \['lookup', 'change', 'ask', 'ask'\]$/);
        if (file === "pages.py") {
          assert.ok(
            out.includes(
              "boundaries [('A', 15), ('B', 0), ('B', 15), ('C', 0), ('C', 15), ('D', 0)]",
            ),
          );
          assert.equal(out.match(/tile [123] value 7\.29116/g)?.length, 3);
        }
        if (file === "loss_lab.py")
          assert.equal(
            out,
            "[0.5, 0.125] nat 1.3863 bit 2.0 PPL 4.0\n[0.5] nat 0.6931 bit 1.0 PPL 2.0\nno targets",
          );
        if (file === "prompts.py")
          assert.equal(
            out,
            "1 valid 4 correct 2 wrong rows [2, 3, 5]\n2 valid 5 correct 4 wrong rows [4]\nsame rules True different input True",
          );
        if (file === "train.py") {
          assert.match(out, /0 train 1\.0986/);
          assert.match(out, /10 train 0\.1517 unseen 1\.0986/);
        }
        if (file === "migration.py") assert.ok(out.includes("(7, 'A', 0)"));
        if (file === "shards.py")
          assert.equal(
            out,
            "write then read 2 1\ncaught up 2\nold shard 3 [(7, 1), (11, 1)]\nwrong route None\nbefore replay [7]\nafter replay [] rows 3",
          );
        if (file === "race.py")
          assert.equal(out, "skipped A\nanswer B\ncancelled True cleaned True");
        if (file === "workers.py")
          assert.equal(out, "serial 91\nbatches [14, 77] total 91");
        if (file === "inputs.py" && p.name === "notes-python") {
          assert.equal(out, "7\n12 None\n3 6\n0 0\nx invalid");
          const code = readFileSync(join(cwd, file), "utf8");
          assert.match(
            run(cmd, ["-c", code.replace("count is None", "not count")], cwd),
            /0 invalid/,
          );
        }
        if (file === "order.py" && p.name === "notes-python") {
          assert.equal(out, "before\ndependency\nhello Lin\nafter");
          assert.ok(
            foundationDocument(
              "read-foundation-python-service",
            ).markdown.includes(readFileSync(join(cwd, file), "utf8").trim()),
          );
        }
        if (file === "jobs.py")
          assert.equal(
            out,
            "child 42\nvalidation count 1..5\nfinished BB\nfinished A:timeout\ninput order ['A:timeout', 'BB']",
          );
        if (p.name === "notes-os") {
          const lab = {
            files: "one file missing A\ntwo files B A",
            processes: "child B parent A\nlose_one 1\nsafe 2",
            scheduling:
              "wait 4 AABBB.A A ran 3 end 7\nwait 2 AABBBA A ran 3 end 6",
            memory:
              "read 235 835\nread 135 not-resident\nwrite 35 protected\nread 35 435\nread 300 outside",
          };
          if (file === "lab.py") assert.equal(out, lab[args[0]]);
          else
            assert.match(out, /pending A b'he'[\s\S]*'ok'.*'hello'.*'1'.*'2'/);
        }
        if (file === "trace.py")
          assert.match(
            out,
            {
              cost: /index 5[\s\S]*index -1$/,
              linear: /stack C queue A$/,
              hashing: /resize 4 2$/,
              trees: /ordered\? False[\s\S]*pop \[2, 3, 7\]$/,
              sort: /merged .*4, 'A'.*4, 'B'/,
              graph: /path \['A', 'B', 'D'\]\ndepth \['A', 'B', 'D', 'C'\]$/,
            }[args[0]],
          );
        if (p.name === "notes-git" && file === "workspace.py")
          assert.ok(
            out.endsWith(
              "handoff C, feature/notes -> main, origin/main unchanged\nafter unstage C C D",
            ),
          );
        if (p.name === "notes-git" && file === "join.py")
          assert.match(
            out,
            /after fetch B A[\s\S]*conflict UU note.txt[\s\S]*second sees B\+C/,
          );
        if (p.name === "notes-git" && file === "history.py") {
          assert.match(
            out,
            /after commit 1 parent[\s\S]*last passing value 4\nfirst failing value 5$/,
          );
          for (const threshold of [1, 7, 8]) {
            const lines = run(
              cmd,
              ["-B", "-S", file, "--first-bad", String(threshold), "--show"],
              cwd,
            ).split("\n");
            assert.ok(lines.includes("last passing value " + (threshold - 1)));
            assert.ok(lines.includes("first failing value " + threshold));
            assert.ok(lines.includes("[first] git bisect reset"));
          }
        }
        if (p.name === "notes-ops" && file === "patterns.py")
          assert.match(
            out,
            /records 2 writes 1 events \['n2'\] counter 1\nsaved records 1 writes 1/,
          );
        if (p.name === "notes-ops" && file === "votes.py") {
          assert.match(
            out,
            /Paxos red green[\s\S]*term 4 granted False vote None[\s\S]*commit index 6 8/,
          );
          assert.match(
            run(cmd, ["-B", "-S", "election.py"], cwd),
            /tie 3[\s\S]*votes required 2/,
          );
        }
        if (p.name === "notes-ops" && file === "backlog.py")
          assert.match(
            out,
            /2 waiting 140 pending\nminute 3 waiting 150 firing\nminute 4 waiting 100 inactive/,
          );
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

test("wildcard lesson demonstrates allowed reads and writes and both compile-time errors", (t) => {
  if (spawnSync("javac", ["-version"]).status !== 0)
    return t.skip("javac unavailable");
  const cwd = workspace(t);
  const { programs } = foundationDocument("read-foundation-java-generics");
  const { name, code } = programs.find(({ name }) => name === "WildcardDemo");
  const source = name + ".java";
  const compile = ["-encoding", "UTF-8", source];
  const save = (body) => writeFileSync(join(cwd, source), body);
  const line = "output.add(7);";
  save(
    code.replace("List<Integer>", "List<Double>").replace("add(3)", "add(3.5)"),
  );
  run("javac", compile, cwd);
  assert.equal(run("java", [name], cwd), "3.5 7");
  for (const example of ["input.add(7);", "Integer item = output.get(0);"]) {
    save(code.replace(line, line + "\n        " + example));
    const fail = spawnSync("javac", ["-XDrawDiagnostics", ...compile], {
      cwd,
      encoding: "utf8",
    });
    assert.notEqual(fail.status, 0);
    assert.match(fail.stderr, /compiler\.err\./);
  }
  save(code.replace(line, line + "\n        Object item = output.get(0);"));
  run("javac", compile, cwd);
  assert.equal(run("java", [name], cwd), "3 7");
});

test("changing only the comparison leaves insertion order intact", (t) => {
  if (spawnSync("javac", ["-version"]).status !== 0)
    return t.skip("javac unavailable");
  const cwd = workspace(t);
  const { files } = foundationDocument("read-foundation-java-ordering").project;
  const source = files.find((f) => f.path === "Order.java").text;
  const changed = source.replace("left.id, right.id", "right.id, left.id");
  for (const [text, sorted] of [
    [source, "[1, 2]"],
    [changed, "[2, 1]"],
  ]) {
    writeFileSync(join(cwd, "Order.java"), text);
    run("javac", ["-encoding", "UTF-8", "Order.java"], cwd);
    assert.deepEqual(run("java", ["Order"], cwd).split("\n"), [
      "compare as Star",
      "-1",
      "1",
      "insertion [2, 1]",
      "by id " + sorted,
    ]);
  }
});

test("an abstract class can host a static entry point but cannot be instantiated", (t) => {
  const version = spawnSync("javac", ["-version"], { encoding: "utf8" });
  if (!/javac 21\./.test(version.stdout || ""))
    return t.skip("pinned JDK 21 unavailable");
  const cwd = workspace(t);
  const { files } = foundationDocument("read-foundation-java-dispatch").project;
  const original = files.find((f) => f.path === "Dispatch.java").text;
  const changed = original.replace(
    /^class Dispatch /,
    "abstract class Dispatch ",
  );
  assert.notEqual(original, changed);
  const save = (text) => writeFileSync(join(cwd, "Dispatch.java"), text);
  const compile = ["-encoding", "UTF-8", "Dispatch.java"];
  for (const text of [original, changed]) {
    save(text);
    run("javac", compile, cwd);
    assert.equal(run("java", ["Dispatch"], cwd), "page note 7\nBase Note");
  }
  save(changed.replace("EntryBase ref =", "new Dispatch(); EntryBase ref ="));
  const failure = spawnSync("javac", ["-XDrawDiagnostics", ...compile], {
    cwd,
    encoding: "utf8",
  });
  assert.notEqual(failure.status, 0);
  assert.match(failure.stderr, /compiler.err.abstract.cant.be.instantiated/);
});

test("Java functions, aliasing and null handling survive a change in inputs", (t) => {
  const version = spawnSync("javac", ["-version"], { encoding: "utf8" });
  if (!/javac 21\./.test(version.stdout || ""))
    return t.skip("pinned JDK 21 unavailable");
  const cwd = workspace(t);
  const { files } = foundationDocument(
    "read-foundation-java8-optional",
  ).project;
  const source = (name) => files.find((f) => f.path === name).text;
  const actions = source("Actions.java"),
    values = source("Values.java");
  function compile(a, v) {
    writeFileSync(join(cwd, "Actions.java"), a);
    writeFileSync(join(cwd, "Values.java"), v);
    run(
      "javac",
      ["--release", "8", "-encoding", "UTF-8", "Actions.java", "Values.java"],
      cwd,
    );
  }
  for (const name of ["Walk.java", "Rules.java"])
    writeFileSync(join(cwd, name), source(name));
  run(
    "javac",
    ["--release", "8", "-encoding", "UTF-8", "Walk.java", "Rules.java"],
    cwd,
  );
  assert.equal(
    run("java", ["Walk"], cwd),
    "true true\nread [A]\nread []\nread [B]\n[A, B]",
  );
  assert.equal(
    run("java", ["Rules"], cwd),
    "true true false\nletters 5\n3 7\n[B, C] []",
  );
  compile(actions, values);
  assert.equal(run("java", ["Actions"], cwd), "2 3\n6 7\nfalse");
  assert.equal(
    run("java", ["Values"], cwd),
    "A 1\nA 1\nbackup 2\nfailed at of 2\n[x!, y]\nconsumed",
  );
  compile(
    actions.replace("present.and(longEnough)", "longEnough.and(present)"),
    values
      .replace(
        "filtered.forEach",
        "filtered.map(s -> new StringBuilder(s)).forEach",
      )
      .replace("String>of(null)", "String>ofNullable(null)"),
  );
  const wrong = spawnSync("java", ["Actions"], { encoding: "utf8", cwd });
  assert.notEqual(wrong.status, 0);
  assert.match(wrong.stderr, /NullPointerException/);
  assert.equal(
    run("java", ["Values"], cwd),
    "A 1\nA 1\nbackup 2\n[x, y]\nconsumed",
  );
});
test("the thread project reproduces lost updates and separates completion from success", (t) => {
  const version = spawnSync("javac", ["-version"], { encoding: "utf8" });
  if (!/javac 21\./.test(version.stdout || ""))
    return t.skip("pinned JDK 21 unavailable");
  const cwd = workspace(t);
  const { files } = foundationDocument(
    "read-foundation-concurrency-memory",
  ).project;
  const cases = [
    [
      "Lost",
      "read 0 0\nseparate 1 whole 2",
      "whole.incrementAndGet()",
      "whole.set(before + 1)",
      /separate 1 whole 1/,
    ],
    [
      "Locks",
      "other read true write false\nholds 2\nholds 1\nholds 0\nafter true",
      "probe(read)",
      "probe(write)",
      /other read false write false/,
    ],
    [
      "Version",
      "plain true stale false fresh true",
      "tagged.set(a, 2)",
      "tagged.set(a, 0)",
      /stale true/,
    ],
    [
      "Signals",
      "before false\nok 1\nfailed unavailable\nok 3\nremaining 0 successes 2",
      "ticket == 2",
      "ticket == 4",
      /remaining 0 successes 3/,
    ],
    [
      "LocalValues",
      "new1\nnull\nnew2\nA\nrejected\nnew3",
      "user.remove();",
      "/* simulate missing cleanup */",
      /rejected\s+B/,
    ],
    [
      "Totals",
      "separate 1 merged 2 updates 2",
      'merge("A", 1',
      'merge("A", 2',
      /merged 4 updates 2/,
    ],
  ];
  for (const broken of [false, true]) {
    for (const [name, , from, to] of cases) {
      const filename = name + ".java";
      const source = files.find((f) => f.path === filename).text;
      writeFileSync(
        join(cwd, filename),
        broken ? source.replace(from, to) : source,
      );
    }
    run(
      "javac",
      ["-encoding", "UTF-8", ...cases.map(([name]) => name + ".java")],
      cwd,
    );
    for (const [name, results, , , symptom] of cases) {
      if (!broken) {
        assert.equal(run("java", [name], cwd), results);
        continue;
      }
      const trial = spawnSync("java", [name], {
        encoding: "utf8",
        cwd,
        timeout: 15000,
      });
      assert.notEqual(trial.status, 0, name);
      assert.match(trial.stderr, /AssertionError/, name);
      assert.match(trial.stdout, symptom, name);
    }
  }
});
test(
  "isolated Redis 7.2 exercises verify separate copies, startup settings and failed writes",
  { timeout: 120000 },
  (t) => {
    const redis = spawnSync("redis-server", ["--version"], {
      encoding: "utf8",
    });
    if (
      !/v=7\.2\./.test(redis.stdout || "") ||
      spawnSync("redis-cli", ["--version"]).status !== 0 ||
      spawnSync("python3", [
        "-c",
        "import sys; sys.exit(sys.version_info < (3,11))",
      ]).status !== 0
    )
      return t.skip("local Redis 7.2, redis-cli and Python 3.11+ required");
    const cwd = workspace(t);
    const { files } = foundationDocument(
      "read-foundation-redis-cluster",
    ).project;
    for (const file of files) writeFileSync(join(cwd, file.path), file.text);
    const python = (...args) => run("python3", ["-B", "-S", ...args], cwd);
    assert.match(python("lab.py"), /WRONGTYPE[\s\S]*9[\s\S]*20$/);
    assert.match(
      python("lab.py", "--threads"),
      /io-threads\n3\nio-threads-do-reads\nyes\nPONG/,
    );
    assert.match(
      python("lab.py", "--restart"),
      /memory restored 0[\s\S]*snapshot restored 1[\s\S]*log restored 3/,
    );
    assert.match(
      python("structures.py"),
      /intset\n2\nlistpack\n1\nhashtable\nset/,
    );
    assert.match(python("snapshot.py"), /AOF no found 1[\s\S]*AOF yes found 0/);
    assert.equal(
      python("capacity.py"),
      "noeviction rejected True evicted False\nvolatile-lru rejected True evicted False\nallkeys-lru rejected False evicted True\nvolatile-lru+ttl rejected False evicted True",
    );
    assert.match(
      python("delivery.py"),
      /^pages [1-9][0-9]* unique notes 16\nlisteners 0\ndelivered A\npending 1 ack 1 pending 0 length 1$/,
    );
    assert.match(
      python("cache.py"),
      /source new cache old[\s\S]*old accepted 0 new accepted 1 cache new[\s\S]*peak 12 loads 12[\s\S]*peak 3 loads 12/,
    );
    assert.match(
      python("owner.py"),
      /old removed 0 owner B[\s\S]*latest 2 page current/,
    );
    assert.match(
      python("copies.py"),
      /initial A A\nack 2 copies B B\nreplica READONLY\nack 1 primary C one C/,
    );
  },
);
test(
  "Kafka 4.1.2 replays the uncommitted position and enforces the effective replica threshold",
  { timeout: 240000, skip: !process.env.LOGOS_TEST_KAFKA_412 },
  (t) => {
    const cwd = workspace(t);
    const { files } = foundationDocument("read-foundation-kafka-log").project;
    for (const { path, text } of files) writeFileSync(join(cwd, path), text);
    const run = spawnSync(
      "python3",
      ["-B", "-S", "broker.py", process.env.LOGOS_TEST_KAFKA_412, "--pair"],
      { cwd, timeout: 210000, encoding: "utf8" },
    );
    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(run.stdout.trim().split(/\r?\n/), [
      "stored 0 0 e7",
      "stored 0 1 e8",
      "stored 1 0 e9",
      "replicas 1 min 2 in-sync 1 stored 0",
      "first received e7 saved none",
      "first received e7 saved 1",
      "first received e8 saved 2",
      "second received e7 saved none",
      "index [5, 5] partitions 10",
      "index [3, 3, 4] partitions 10",
      "audit [10] partitions 10",
      "index [3, 3, 4] partitions 10",
      "replicas 2 min 2 in-sync 2 stored 0",
      "replicas 2 min 2 in-sync 1 NotEnoughReplicasException",
    ]);
  },
);
test(
  "RabbitMQ 4.2.9 returns an unroutable publish, dead-letters a rejection and restores only confirmed persistent content from a classic queue",
  {
    timeout: 185000,
    skip: !process.env.LOGOS_TEST_RABBIT_429,
  },
  (t) => {
    const cwd = workspace(t);
    for (const { path, text } of foundationDocument(
      "read-foundation-kafka-rabbit",
    ).project.files)
      writeFileSync(join(cwd, path), text);
    const result = spawnSync(
      process.env.LOGOS_TEST_PIKA_PYTHON || "python3",
      ["-B", "rabbit_lab.py", process.env.LOGOS_TEST_RABBIT_429],
      { cwd, encoding: "utf8", timeout: 180000 },
    );
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(result.stdout.trim().split(/\r?\n/), [
      "returned A",
      "dead letter B rejected",
      "before restart 2",
      "after restart 1 D",
    ]);
  },
);
test(
  "promtool validates the alert delay and catches the one-minute counterexample",
  { skip: !process.env.LOGOS_TEST_PROMTOOL_350 },
  (t) => {
    const cwd = workspace(t);
    const tool = process.env.LOGOS_TEST_PROMTOOL_350;
    for (const { path, text } of foundationDocument(
      "read-foundation-distributed-metrics",
    ).project.files)
      writeFileSync(join(cwd, path), text);
    assert.match(
      run(tool, ["check", "rules", "backlog.rules.yaml"], cwd),
      /SUCCESS/,
    );
    const args = ["test", "rules", "backlog.test.yaml"];
    assert.match(run(tool, args, cwd), /SUCCESS/);
    const file = join(cwd, "backlog.rules.yaml");
    writeFileSync(
      file,
      readFileSync(file, "utf8").replace("for: 2m", "for: 1m"),
    );
    const error = spawnSync(tool, args, { cwd, encoding: "utf8" });
    assert.equal(error.status, 1);
    assert.match(error.stderr + error.stdout, /BacklogHigh, time: 2m/);
  },
);
test(
  "Elasticsearch 8.19.9 differentiates immediate GET and search, scoring, allocation and missing hits on two shards",
  { timeout: 260000, skip: !process.env.LOGOS_TEST_ES_8199 },
  (t) => {
    const cwd = workspace(t);
    for (const { path, text } of foundationDocument(
      "read-foundation-distributed-search",
    ).project.files)
      writeFileSync(join(cwd, path), text);
    const result = spawnSync(
      "python3",
      ["-B", "-S", "search_live.py", process.env.LOGOS_TEST_ES_8199],
      { cwd, timeout: 250000, encoding: "utf8" },
    );
    assert.equal(result.status, 0, result.stderr);
    const lines = result.stdout.trim().split(/\r?\n/);
    assert.deepEqual(lines.slice(0, 7), [
      "get True search 0",
      "after refresh 2 rank 2 1",
      "score 0.47 0.6463",
      "replica unassigned same_shard True",
      "scored shards 2 hits 20 missing 0",
      "filtered shards 2 hits 20 missing 0",
      "shortened shards 2 hits 10 missing 10",
    ]);
    assert.match(lines[7], /^scored requests 25 p95_ms \d/);
    assert.match(lines[8], /^filtered requests 25 p95_ms \d/);
  },
);
test(
  "Compose resolves the published Dockerfile and exposes the demo only on loopback",
  { skip: !process.env.LOGOS_TEST_COMPOSE_2403 },
  (t) => {
    const cwd = workspace(t);
    const command = process.env.LOGOS_TEST_COMPOSE_2403;
    for (const { path, text } of foundationDocument(
      "read-foundation-engineering-containers",
    ).project.files)
      writeFileSync(join(cwd, path), text);
    const args = ["--project-name", "notes-lab", "config"];
    run(command, [...args, "--quiet"], cwd);
    const result = JSON.parse(run(command, [...args, "--format", "json"], cwd));
    const { build, ports } = result.services.notes;
    assert.equal(build.dockerfile, "Dockerfile");
    assert.equal(ports.length, 1);
    assert.equal(ports[0].host_ip, "127.0.0.1");
    assert.equal(ports[0].target, 8017);
    assert.equal(ports[0].published, "8017");
  },
);
test(
  "the standalone Retrofit and OkHttp example distinguishes caching, conversion and queued calls",
  { timeout: 140000, skip: !process.env.LOGOS_TEST_GRADLE_813 },
  (t) => {
    const cwd = workspace(t);
    for (const { path, text } of foundationDocument(
      "read-foundation-android-network",
    ).project.files) {
      mkdirSync(dirname(join(cwd, path)), { recursive: true });
      writeFileSync(join(cwd, path), text);
    }
    const result = spawnSync(
      process.env.LOGOS_TEST_GRADLE_813,
      ["--offline", "--no-daemon", "--max-workers=2", "-p", "http", "run"],
      { cwd, timeout: 132000, encoding: "utf8" },
    );
    assert.equal(result.status, 0, result.stderr);
    const output = result.stdout.replaceAll("\r\n", "\n");
    assert.ok(
      output.includes(
        "/notes/7 cache false\n/notes/7 cache true\n/notes/8 cache false",
      ),
    );
    assert.match(output, /application 3 network 2 distinct connections [1-9]/);
    assert.ok(
      output.includes(
        "HTTP 200, conversion failed\nrunning 1 queued 1\nsync 200 queued 1\nasync 200 200",
      ),
    );
  },
);
test(
  "starter Kotlin fixture matches the three runnable snippets without any Android build",
  { timeout: 120000 },
  (t) => {
    const cwd = workspace(t);
    const lessons = ["android-start", "android-kotlin"].map((s) =>
      foundationDocument("read-foundation-" + s),
    );
    const wanted = ["note 7\nnote 9", "0\n[ADA]", "[A, B]\n[A]"];
    for (const { project: p, markdown } of lessons) {
      assert.equal(p.name, "notes-kotlin");
      assert.ok(p.paperFirst);
      for (const { path, text } of p.files.filter((f) =>
        p.command.includes(f.path),
      )) {
        assert.ok(markdown.includes(text.trim()), path);
        writeFileSync(join(cwd, path), text);
      }
    }
    if (spawnSync("kotlinc", ["-version"]).error?.code === "ENOENT")
      return t.skip("kotlinc unavailable");
    for (const { project } of lessons) {
      for (const line of project.command.split("\n")) {
        const [command, ...args] = line.split(" ");
        assert.ok(command === "kotlinc" || command === "java");
        const result = run(command, args, cwd);
        if (command === "java") assert.equal(result, wanted.shift());
      }
    }
    assert.equal(wanted.length, 0);
  },
);

test("address and transport labs distinguish the on-paper model from local TCP and UDP reads", (t) => {
  const cwd = workspace(t);
  const lab = (name) =>
    foundationDocument("read-foundation-networks-" + name).project;
  const source = (name) =>
    lab("address").files.find((f) => f.path === name).text;
  for (const [id, file] of [
    ["address", "path.py"],
    ["transport", "stream.py"],
  ]) {
    assert.equal(lab(id).command, "python3 " + file);
    writeFileSync(join(cwd, file), source(file));
  }
  assert.equal(
    run("python3", ["-B", "-S", "path.py"], cwd),
    "IP 192.0.2.20 link 192.0.2.20\nIP 198.51.100.8 link 192.0.2.1\nIP 192.0.3.20 link 192.0.2.1",
  );
  const changed = spawnSync(
    "python3",
    ["-B", "-S", "-c", source("path.py").replace("/24", "/23")],
    { cwd, encoding: "utf8" },
  );
  assert.notEqual(changed.status, 0);
  assert.match(changed.stderr, /AssertionError/);
  assert.match(changed.stdout, /192\.0\.3\.20 link 192\.0\.3\.20/);
  const out = run("python3", ["-B", "-S", "stream.py"], cwd);
  assert.equal(
    out,
    "receive 10 expect 11\nreceive 11 expect 12\nreceive 13 expect 12\nreceive 12 expect 14\nTCP b'a' b'bcd'\nUDP b'ab'\nUDP b'cd'",
  );
  const code = source("stream.py").replace(
    "take(receiver, 1), take(receiver, 3)",
    "take(receiver, 2), take(receiver, 2)",
  );
  assert.equal(
    run("python3", ["-B", "-S", "-c", code], cwd),
    out.replace("b'a' b'bcd'", "b'ab' b'cd'"),
  );
});

test("service discovery and container lessons start the advertised local service and verify 200, 404 and restart", (t) => {
  const cwd = workspace(t);
  for (const id of ["distributed-services", "engineering-containers"]) {
    const { project } = foundationDocument("read-foundation-" + id);
    assert.equal(project.command, "python3 service.py");
    for (const f of project.files.filter((f) =>
      ["service.py", "lab.py"].includes(f.path),
    ))
      writeFileSync(join(cwd, f.path), f.text);
  }
  const program = [
    "import subprocess,sys",
    "from urllib.parse import urlsplit",
    "from http.client import HTTPConnection",
    "for extra in ([], ['--long']):",
    "    child = subprocess.Popen([sys.executable,'-B','-S','service.py','--port','0',*extra], stdout=subprocess.PIPE, text=True)",
    "    try:",
    "        url = urlsplit(child.stdout.readline().strip())",
    "        assert url.hostname == '127.0.0.1' and url.port and url.path == '/notes/7'",
    "        for path in (url.path, '/health', '/missing'):",
    "            conn = HTTPConnection('127.0.0.1',url.port,timeout=3)",
    "            conn.request('GET',path)",
    "            reply = conn.getresponse()",
    "            body = reply.read().decode()",
    "            print(reply.status,body if reply.status == 200 else path)",
    "            conn.close()",
    "    finally:",
    "        child.terminate()",
    "        child.wait(timeout=5)",
  ].join("\n");
  assert.equal(
    run("python3", ["-B", "-S", "-c", program], cwd),
    "200 note 7\n200 ok\n404 /missing\n200 study note 7\n200 ok\n404 /missing",
  );
});
