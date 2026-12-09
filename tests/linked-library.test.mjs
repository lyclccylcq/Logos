import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { offlineTeaching } from "../server/tutor-materials.mjs";
import {
  combinedReadingCatalog as catalog,
  linkedReadingCatalog as linked,
} from "../server/reading-catalog.mjs";
import { foundationMetadata } from "../server/foundations.mjs";

test("all five original Java 8 entries resolve, including the deleted original, while blocked articles stay explicit", () => {
  const series = catalog.series.find((item) => item.id === "java8");
  assert.equal(series.sourceIds.length, 5);
  assert.ok(
    series.sourceIds.every((id) =>
      catalog.sources.some(
        (item) => item.id === id && item.sectionIds.length > 0,
      ),
    ),
  );
  const recovered = catalog.sources.find(
    (item) => item.id === "j-java8-functions",
  );
  assert.equal(recovered.gitBlob, "1674edc4b40123b29d160dd68af7210e35b03221");
  assert.equal(recovered.resolution, "historical");
  assert.ok(
    catalog.sources.some(
      (item) => item.id === "j-roadmap" && item.retainedCharacters > 5000,
    ),
  );
  const pending = linked.sources.filter(
    (item) => item.resolution === "pending",
  );
  assert.equal(pending.length, 5);
  assert.ok(
    pending.every(
      (item) => item.sectionIds.length === 0 && item.retainedCharacters === 0,
    ),
  );
  const entries = linked.coverage.filter(
    (item) => item.sourceId === recovered.id,
  );
  assert.equal(entries.length, 1);
  assert.ok(
    linked.coverage.some((item) => item.repository.startsWith("Lau-Jonathan")),
  );
  assert.ok(
    linked.coverage.every((item) => /^https:\/\//.test(item.url)),
    "coverage evidence links must not resolve relative to the app",
  );
});

test("teaching layers select different substantive documents and never manufacture a missing deep lesson", () => {
  const point = {
    title: "HashMap 扩容",
    explanation: "personal card",
    sources: [
      {
        kind: "repository",
        id: "original",
        url: "https://example.test/article#L10-L20",
      },
    ],
  };
  const catalog = {
    foundations: [
      {
        id: "foundation",
        subjectId: "java",
        stage: 1,
        title: "HashMap 的键值与扩容",
        concepts: [{ term: "键值" }],
      },
    ],
    sections: [
      {
        id: "mechanism",
        sourceId: "original",
        subjectId: "java",
        topicId: "map",
        title: "HashMap 扩容原理",
        startLine: 10,
        endLine: 20,
        sequence: 1,
        codeBlocks: 0,
      },
      {
        id: "implementation",
        sourceId: "original",
        subjectId: "java",
        topicId: "map",
        title: "扩容实现与边界",
        startLine: 30,
        endLine: 60,
        sequence: 2,
        codeBlocks: 1,
      },
    ],
  };
  const documents = {
    foundation: {
      title: "对象与键值",
      markdown: "FOUNDATION: an example of mapping keys to values",
    },
    mechanism: {
      title: "扩容机制",
      markdown: "MECHANISM: complete steps and preconditions",
    },
    implementation: {
      title: "实现与边界",
      markdown: "IMPLEMENTATION: complete code and failure boundary",
    },
  };
  const output = Object.fromEntries(
    ["simple", "standard", "deep"].map((depth) => [
      depth,
      offlineTeaching({
        point,
        depth,
        domainId: "java",
        catalog,
        readSection: (id) => documents[id],
      }),
    ]),
  );
  assert.match(output.simple, /FOUNDATION/);
  assert.doesNotMatch(output.simple, /MECHANISM|IMPLEMENTATION/);
  assert.match(output.standard, /MECHANISM/);
  assert.doesNotMatch(output.standard, /FOUNDATION|IMPLEMENTATION/);
  assert.match(output.deep, /IMPLEMENTATION/);
  assert.doesNotMatch(output.deep, /FOUNDATION|MECHANISM/);
  assert.match(
    offlineTeaching({
      point,
      depth: "deep",
      domainId: "java",
      catalog,
      readSection: () => null,
    }),
    /尚未提供这一层的独立讲解/,
  );
});

test("HTML conversion preserves complete code, tables and figures, and flags unresolved dynamic images", () => {
  const script = String.raw`
from importlib.machinery import SourceFileLoader
from urllib.parse import quote
import json
m=SourceFileLoader('reading_html','scripts/html-reading.py').load_module()
html='<div class="article-main"><p>'+('explanation '*70)+'</p><pre>List&lt;T&gt; items;\nif (a &lt; b) run();</pre><table><tr><th>key</th><th>value</th></tr><tr><td>A</td><td>B</td></tr></table><img src="https://example.test/chart.png"><img class="content-image" data-src="opaque-base64-token"></div>'
body=m.article_markdown(html,'sohu','https://example.test/post')
assert 'List<T> items;\nif (a < b) run();' in body
assert '| key | value |' in body
assert 'https://example.test/chart.png' in body
assert '原文配图待恢复' in body
assert 'https://example.test/opaque-base64-token' not in body
`;
  const result = spawnSync("python3", ["-c", script], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
});

const javac = spawnSync("javac", ["-version"], { encoding: "utf8" });
test(
  "the five Java 8 runnable lessons compile for Java 8 and produce their documented results",
  { skip: javac.status !== 0 },
  () => {
    const directory = mkdtempSync(join(tmpdir(), "logos-java8-lessons-"));
    const expected = {
      "java8-lambda": ["2", "2", "2"],
      "java8-functions": ["true", "[JAVA]", "7", "new"],
      "java8-stream": ["filter 1", "filter 2", "map 2", "[20]"],
      "java8-collectors": ["2", "11", "2"],
      "java8-optional": ["ADA", "unknown", "Ada"],
    };
    try {
      for (const [file, lines] of Object.entries(expected)) {
        const markdown = readFileSync(
          new URL("../content/foundations/" + file + ".md", import.meta.url),
          "utf8",
        );
        const source = markdown.match(/```java\n([\s\S]+?)\n```/)[1],
          name = source.match(/public class (\w+)/)[1];
        const path = join(directory, name + ".java");
        writeFileSync(path, source);
        const old = /javac 1\.8/.test(javac.stdout + javac.stderr);
        const compile = spawnSync(
          "javac",
          [
            ...(old ? ["-source", "8", "-target", "8"] : ["--release", "8"]),
            "-d",
            directory,
            path,
          ],
          { encoding: "utf8" },
        );
        assert.equal(compile.status, 0, compile.stderr);
        const result = spawnSync("java", ["-cp", directory, name], {
          encoding: "utf8",
        });
        assert.equal(result.status, 0, result.stderr);
        assert.deepEqual(result.stdout.trim().split(/\r?\n/), lines);
      }
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
    assert.ok(
      foundationMetadata.filter((item) => item.file.startsWith("java8-"))
        .length === 5,
    );
  },
);
