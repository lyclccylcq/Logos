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
  assert.equal(projects.length, 23);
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
        if (p.name === "notes-git" && file === "join.py")
          assert.match(
            out,
            /after fetch B A[\s\S]*conflict UU note.txt[\s\S]*second sees B\+C/,
          );
        if (p.name === "notes-git" && file === "history.py")
          assert.match(
            out,
            /after commit 1 parent[\s\S]*first failing value 5/,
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
      "replicas 2 min 2 in-sync 2 stored 0",
      "replicas 2 min 2 in-sync 1 NotEnoughReplicasException",
    ]);
  },
);
