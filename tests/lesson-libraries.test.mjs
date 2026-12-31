import { foundationDocument } from "./helpers/lesson-examples.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { projects } from "../content/foundations/projects/index.mjs";

// Opt into an installed local interpreter. Never install packages, contact
// inference providers or read an existing learner's project in this suite.
function exercise(name, project, tool, check) {
  const python = process.env["LOGOS_TEST_" + tool + "_PYTHON"];
  test(name, { timeout: 175000, skip: !python }, (t) => {
    const cwd = mkdtempSync(join(tmpdir(), "logos-example-"));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    const first = projects.find((p) => p.name === project).lessons[0];
    const { files } = foundationDocument("read-foundation-" + first).project;
    for (const file of files) writeFileSync(join(cwd, file.path), file.text);
    check((file, options = {}) => {
      assert.ok(
        files.some((f) => f.path === file),
        file,
      );
      const r = spawnSync(python, ["-B", file, ...(options.args || [])], {
        cwd,
        encoding: "utf8",
        timeout: 60000,
        env: {
          ...process.env,
          PYTHONUTF8: "1",
          PYTHONDONTWRITEBYTECODE: "1",
          HF_HOME: cwd,
          HF_HUB_OFFLINE: "1",
          TRANSFORMERS_OFFLINE: "1",
          HF_HUB_DISABLE_TELEMETRY: "1",
          LANGSMITH_TRACING: "false",
          LANGCHAIN_TRACING_V2: "false",
          PYTHONPATH: options.packages || "",
        },
      });
      assert.ifError(r.error);
      assert.equal(r.status, 0, project + "/" + file + " " + r.stderr);
      return r.stdout.trim().replaceAll("\r\n", "\n");
    });
  });
}

exercise(
  "local tokenizer, gradient and optimizer comparisons use the bundled toy inputs",
  "notes-ai",
  "TORCH",
  (run) => {
    const tokens = run("library_tokens.py");
    assert.match(tokens, /vocab 7 pieces \['l', 'o', 'w', 'l', 'o', 'g'\]/);
    assert.match(tokens, /vocab 8 pieces \['lo', 'w', 'lo', 'g'\]/);
    assert.match(tokens, /unseen \['lo', 'w', '\[UNK\]'\]/);
    assert.match(
      run("torch_lab.py"),
      /gradient \[0.1667, -0.3333, 0.1667\][\s\S]*10 train 0.1517 unseen 1.0986/,
    );
    assert.equal(run("optimizer_lab.py"), "Adam 1.9\nAdamW 1.98");
  },
);

exercise(
  "tensor scripts preserve offsets, cache shapes and the frozen LoRA base",
  "notes-attention",
  "TORCH",
  (run) => {
    assert.match(
      run("heads.py"),
      /heads 4 scores \[2, 4, 3, 3\] output \[2, 3, 8\] both ok/,
    );
    assert.match(run("positions.py"), /offset 3 ok/);
    assert.match(
      run("cache.py"),
      /KV heads 1 elements 40 three paths ok[\s\S]*past 2 \[6\.0, 10\.0\]/,
    );
    assert.match(
      run("adapt.py"),
      /after \[\[2.6015625, 0.6015625\]\] merged ok/,
    );
    run("test_tensor.py");
  },
);

exercise(
  "weighted gradient reduction among two Gloo workers on loopback",
  "notes-serving",
  "GLOO",
  (run) => {
    const output = run("workers.py");
    for (const i of [0, 1])
      assert.ok(
        output.includes("worker " + i + " total [-1.0, 4.0] weight 1.025"),
      );
  },
);

exercise(
  "repetition penalty matches the installed Transformers 4.47.1 for all 1920 cases",
  "notes-serving",
  "SCORES",
  (run) => {
    assert.match(
      run("score_check.py", {
        packages: process.env.LOGOS_TEST_TRANSFORMERS_DIR,
      }),
      /versions 2\.10\.0\S* 4\.47\.1\nchecked 1920$/,
    );
  },
);

exercise(
  "Faiss exact and grouped comparisons lose and recover the same nearest point",
  "notes-search",
  "FAISS",
  (run) => {
    assert.equal(
      run("buckets.py"),
      "all B 0.16\none bucket C 3.24\nboth buckets B 0.16",
    );
  },
);

exercise(
  "tool input validation, local MCP, pipeline and checkpoint examples run without a provider",
  "notes-agent",
  "AGENT",
  (run) => {
    const validated = run("typed_args.py");
    assert.equal(validated.match(/^invalid /gm)?.length, 6);
    assert.match(validated, /invalid extra_forbidden/);
    assert.match(
      run("mcp_lab.py"),
      /tools True[\s\S]*18:00 \[A2\][\s\S]*资料不足\ncall \{\} invalid/,
    );
    assert.match(
      run("chains.py"),
      /roles \['system', 'human'\][\s\S]*many \['18:00 \[A2\]', '资料不足'\]\nmissing day/,
    );
    assert.equal(
      run("messages.py"),
      [
        "received [('r2', '9'), ('r1', '5')]",
        "ordered [('r1', '5'), ('r2', '9')]",
        "stop permission",
        "stop arguments",
        "stop call id",
        "stop call id",
        "stop missing reply",
        "stop unexpected reply",
      ].join("\n"),
    );
    assert.match(
      run("graph_lab.py"),
      /one paused[\s\S]*one 周日 18:00 \[A2\]\ntwo 资料不足[\s\S]*three 未确认[\s\S]*attempts 2 success True\nattempts 3 success False/,
    );
    assert.equal(
      run("restart.py"),
      "start ('verify',) ['A2']\nresume 周日 18:00 [A2]",
    );
  },
);

exercise(
  "local multimodal routing abstains if the requested drawing is unavailable",
  "notes-frontier",
  "AGENT",
  (run) => {
    assert.match(
      run("fusion.py"),
      /方形标记 \[示意图右下\]\n\['notice', 'patch'\] 图示无法核实/,
    );
  },
);

exercise(
  "ASGI requests validate types and use the overridden identity",
  "notes-python",
  "API",
  (run) => {
    assert.equal(
      run("api_lab.py"),
      "200 observed {'name': 'Lin', 'preview': 'AA'}\n422 observed rejected\n422 observed rejected\n200 observed {'name': 'Bo', 'preview': 'AA'}",
    );
  },
);

exercise(
  "real WebSocket greetings and replies stay ordered on loopback",
  "notes-wire",
  "WIRE",
  (run) => {
    assert.equal(run("duplex.py"), "ready\n1 A\n2 B");
  },
);

exercise(
  "trace identity and parentage survive only when context crosses the connection",
  "notes-ops",
  "TRACE",
  (run) => {
    assert.equal(
      run("telemetry.py"),
      "status 200 forward True same True parent True\nstatus 200 forward False same False parent False",
    );
  },
);
exercise(
  "JDK 21 client reaches the Python loopback server with idempotent retries",
  "notes-frontier",
  "CLIENT",
  (run) => {
    const lines = run("pair.py", { args: ["--java"] }).split("\n");
    assert.deepEqual(
      lines.slice(0, 5).map((line) => line.split(" ", 1)[0]),
      ["200", "200", "409", "200", "422"],
    );
    assert.equal(lines.at(-1), "receipts 2");
  },
);
