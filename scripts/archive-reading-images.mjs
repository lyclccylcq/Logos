import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { promisify } from "node:util";
import { execFile as run } from "node:child_process";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { unified } from "unified";
import parse from "remark-parse";
import { readingMarkdown, imageUrl } from "../shared/reading-markdown.mjs";
const execFile = promisify(run);
const args = process.argv.slice(2),
  flag = (key, fallback) =>
    args.includes(key) ? args[args.indexOf(key) + 1] : fallback;
const bundlePath = flag("--bundle", "data/library/repository-library.json");
const catalog = JSON.parse(
  readFileSync(
    flag("--catalog", "content/reading-library/catalog.json"),
    "utf8",
  ),
);
const cachePath = flag(
  "--image-cache",
  join(dirname(bundlePath), "image-assets.json"),
);
const bundle = JSON.parse(readFileSync(bundlePath, "utf8"));
const hash = (value) => createHash("sha256").update(value).digest("hex");
const urls = new Set();
function walk(node, source) {
  if (node.type === "image") {
    const url = imageUrl(node.url, source);
    if (url) urls.add(url);
  }
  for (const child of node.children || []) walk(child, source);
}
for (const document of bundle.documents) {
  const source = catalog.sources.find((source) => source.id === document.id);
  walk(unified().use(parse).parse(readingMarkdown(document.markdown)), source);
}
const existing = new Map(
  (existsSync(cachePath)
    ? JSON.parse(readFileSync(cachePath, "utf8"))
    : bundle.assets
  ).map((asset) => [asset.url, asset]),
);
const github = async (path) =>
  JSON.parse(
    (
      await execFile("gh", ["api", path], {
        encoding: "utf8",
        maxBuffer: 24_000_000,
        timeout: 45_000,
      })
    ).stdout,
  );
const repositoryCache = new Map(),
  treeCache = new Map();
for (const url of urls) {
  const match = url.match(
    /^https:\/\/cdn\.jsdelivr\.net\/gh\/([\w.-]+)\/([\w.-]+)(?:@([^/]+))?\/(.+)$/,
  );
  if (!match) continue;
  const name = match[1] + "/" + match[2];
  if (!repositoryCache.has(name)) {
    try {
      repositoryCache.set(name, await github("repos/" + name));
    } catch {
      repositoryCache.set(name, null);
    }
  }
  const repository = repositoryCache.get(name);
  if (!repository) continue;
  const key =
    repository.full_name + "@" + (match[3] || repository.default_branch);
  if (!treeCache.has(key)) {
    try {
      const tree = await github(
        "repos/" +
          repository.full_name +
          "/git/trees/" +
          encodeURIComponent(match[3] || repository.default_branch) +
          "?recursive=1",
      );
      treeCache.set(key, tree.truncated ? null : tree);
    } catch {
      treeCache.set(key, null);
    }
  }
}
function mime(bytes) {
  return bytes
    .subarray(0, 8)
    .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    ? "image/png"
    : bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
      ? "image/jpeg"
      : /^GIF8[79]a/.test(bytes.subarray(0, 6).toString())
        ? "image/gif"
        : bytes.subarray(0, 4).toString() === "RIFF" &&
            bytes.subarray(8, 12).toString() === "WEBP"
          ? "image/webp"
          : null;
}
async function fetchImage(url) {
  if (existing.has(url)) return existing.get(url);
  let bytes,
    origin = {};
  const match = url.match(
    /^https:\/\/cdn\.jsdelivr\.net\/gh\/([\w.-]+)\/([\w.-]+)(?:@([^/]+))?\/(.+)$/,
  );
  if (match) {
    const repository = repositoryCache.get(match[1] + "/" + match[2]);
    const key =
      repository &&
      repository.full_name + "@" + (match[3] || repository.default_branch);
    const tree = treeCache.get(key);
    if (tree) {
      const path = decodeURIComponent(match[4]).split(/[?#]/)[0];
      let item = tree.tree.find(
        (item) => item.type === "blob" && item.path === path,
      );
      if (!item) {
        const filename = path.split("/").at(-1);
        const candidates = tree.tree.filter(
          (item) =>
            item.type === "blob" && item.path.split("/").at(-1) === filename,
        );
        if (candidates.length === 1) item = candidates[0];
      }
      if (!item && path.includes("thumbnail")) {
        const prefix = path.split("/").at(-1).split("thumbnail")[0];
        const candidates = tree.tree.filter(
          (item) =>
            item.type === "blob" &&
            item.path.split("/").at(-1).startsWith(prefix),
        );
        if (candidates.length === 1) item = candidates[0];
      }
      if (item && item.size <= 8_000_000) {
        try {
          const blob = await github(
            "repos/" + repository.full_name + "/git/blobs/" + item.sha,
          );
          bytes = Buffer.from(blob.content, "base64");
          const actual = createHash("sha1")
            .update("blob " + bytes.length + "\0")
            .update(bytes)
            .digest("hex");
          if (actual !== item.sha) bytes = null;
          else
            origin = {
              repository: repository.full_name,
              gitBlob: item.sha,
              treeSha: tree.sha,
              recoveredPath: item.path,
            };
        } catch {}
      }
    }
  }
  if (!bytes) {
    try {
      bytes = (
        await execFile(
          "curl",
          [
            "--fail",
            "--silent",
            "--show-error",
            "--location",
            "--max-redirs",
            "3",
            "--proto",
            "=https",
            "--proto-redir",
            "=https",
            "--max-time",
            "18",
            "--max-filesize",
            "8000000",
            url,
          ],
          { encoding: "buffer", maxBuffer: 8_000_001, timeout: 22_000 },
        )
      ).stdout;
    } catch {
      return null;
    }
  }
  const type = mime(bytes);
  if (!type || bytes.length > 8_000_000) return null;
  return {
    id: hash(url),
    url,
    mime: type,
    sha256: hash(bytes),
    base64: bytes.toString("base64"),
    ...origin,
  };
}
const pending = [...urls],
  assets = [],
  unavailable = [];
let index = 0,
  done = 0;
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (;;) {
      const current = index++;
      if (current >= pending.length) return;
      const url = pending[current];
      const asset = await fetchImage(url);
      if (asset) assets.push(asset);
      else unavailable.push(url);
      done++;
      if (done % 25 === 0)
        console.log(
          JSON.stringify({
            checked: done,
            downloaded: assets.length,
            unavailable: unavailable.length,
          }),
        );
    }
  }),
);
writeFileSync(cachePath, JSON.stringify(assets), { mode: 0o600 });
bundle.assets = assets;
bundle.unavailableImages = unavailable;
writeFileSync(bundlePath, JSON.stringify(bundle) + "\n", { mode: 0o600 });
const report = {
  total: urls.size,
  downloaded: assets.length,
  unavailable,
  bytes: assets.reduce((n, a) => n + Buffer.from(a.base64, "base64").length, 0),
};
writeFileSync(
  flag("--report", join(dirname(bundlePath), "image-report.json")),
  JSON.stringify(report, null, 2) + "\n",
);
console.log(JSON.stringify({ ...report, unavailable: unavailable.length }));
