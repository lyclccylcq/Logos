// Only authored lesson blocks use these annotations. Build the downloadable
// file from the very same snippet or operation table that the learner sees.
const collectionTables = new Set([
  "java-list",
  "java-set",
  "java-map",
  "java-queue",
  "java-list-storage",
]);

function collectionSteps(markdown, source) {
  const variable = source.match(/(\w+) = new /)?.[1];
  const lines = [source],
    expected = [];
  for (const row of markdown.split("\n").filter((s) => s.startsWith("| `"))) {
    const match = row.match(
      /^\| `([^`]+)` \| (?:`([^`]+)`|无) \| `([^`]+)` \|$/,
    );
    if (!match || !match[1].startsWith(variable + "."))
      throw new Error("Invalid collection step: " + row);
    const [, call, result, state] = match;
    if (result === undefined) lines.push(call + ";");
    else {
      lines.push("System.out.println(" + call + ");");
      expected.push(result);
    }
    lines.push("System.out.println(" + variable + ");");
    expected.push(state);
  }
  return {
    body: lines.join("\n"),
    expected: expected.join("\n"),
    imports: Array.from(markdown.matchAll(/`(java\.util\.\w+)`/g), (m) => m[1]),
  };
}

export function javaPrograms(file, markdown) {
  const blocks = markdown.matchAll(
    /^```java(?: (snippet|program))?\n([\s\S]+?)\n```(?:\n\n([^\n]+))?/gm,
  );
  const programs = [];
  for (const [, format, source, description = ""] of blocks) {
    let body = source;
    let imports = Array.from(
      description.matchAll(/`(java\.[a-z.]+\.\*)`/g),
      (m) => m[1],
    );
    let expected = description.match(/^输出 `([^`\n]+)`。/)?.[1];
    let setup;
    if (file === "java-resources")
      setup =
        "同一目录新建 UTF-8 纯文本 notes.txt，第一行写“第一行”（不含引号）。";
    if (collectionTables.has(file)) {
      ({ body, imports, expected } = collectionSteps(markdown, source));
      setup =
        "已经把下表各行依次接在初始化之后。每行操作先打印返回值（无返回值时跳过），再打印当前容器。";
    } else if (file === "concurrency-wait") {
      body +=
        '\nSignal s = new Signal();\nThread t = new Thread(s::signal);\nt.start();\ns.await();\nt.join();\nSystem.out.println("ready");';
      expected = "ready";
    }
    if (!expected) throw new Error("Missing output for Java exercise " + file);
    const name =
      format === "program"
        ? source.match(/^class (\w+)/m)?.[1]
        : file
            .split("-")
            .map((word) => word[0].toUpperCase() + word.slice(1))
            .join("") +
          (programs.length + 1);
    if (!name) throw new Error("Missing Java entry for " + file);
    const code = [
      ...imports.map((s) => "import " + s + ";"),
      ...(format === "program"
        ? [source]
        : [
            "class " + name + " {",
            "    public static void main(String[] args) throws Exception {",
            ...body.split("\n").map((s) => (s ? "        " + s : "")),
            "    }",
            "}",
          ]),
    ].join("\n");
    programs.push({ source, name, expected, setup, code });
  }
  return programs.length ? programs : undefined;
}
