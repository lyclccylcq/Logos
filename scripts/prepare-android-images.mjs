// Run explicitly on the private backend. The app and tests never download images.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { join, dirname } from "node:path";
import { parseArgs } from "node:util";
import images from "../content/reading-library/android/images.json" with { type: "json" };
import {
  androidReadingBundle,
  androidReadingCatalog,
} from "../server/android-library.mjs";
import { validateReadingBundle } from "../server/reading-library.mjs";

const { values } = parseArgs({
  options: {
    check: { type: "boolean" },
    fetch: { type: "boolean" },
    "source-dir": { type: "string" },
  },
});
const directory = values["source-dir"];
if ([values.check, values.fetch, directory].filter(Boolean).length !== 1)
  throw new Error(
    "Choose --check, --fetch, or --source-dir <directory of SHA-256 named files>.",
  );
const archive =
  process.env.LOGOS_ANDROID_IMAGES ||
  join(
    dirname(
      process.env.LOGOS_READING_BUNDLE ||
        "data/library/repository-library.json",
    ),
    "android-images.json",
  );
const hash = (value) => createHash("sha256").update(value).digest("hex");

function download({ url, size, gitBlob }) {
  if (gitBlob && /^[a-f0-9]{40}$/.test(gitBlob)) {
    const json = execFileSync(
      "gh",
      ["api", "repos/android/nowinandroid/git/blobs/" + gitBlob],
      { encoding: "utf8", timeout: 30_000, maxBuffer: 2 * size + 4096 },
    );
    const data = JSON.parse(json);
    if (data.sha !== gitBlob || data.encoding !== "base64")
      throw new Error("Unexpected GitHub image response");
    return Buffer.from(data.content, "base64");
  }
  const hosts = ["upload-images.jianshu.io", "ww1.sinaimg.cn"];
  const target = new URL(url);
  if (target.protocol !== "https:" || !hosts.includes(target.host))
    throw new Error("Unexpected Android image host");
  return execFileSync(
    "curl",
    [
      "--disable",
      "--fail",
      "--silent",
      "--show-error",
      "--proto",
      "=https",
      "--max-time",
      "25",
      "--retry",
      "2",
      "--max-filesize",
      String(size),
      url,
    ],
    { timeout: 85_000, maxBuffer: size },
  );
}

function prepare() {
  const assets = [];
  for (const image of images) {
    const { url, mime, sha256, size } = image;
    const bytes = directory
      ? readFileSync(join(directory, sha256))
      : download(image);
    if (bytes.length !== size || hash(bytes) !== sha256)
      throw new Error(
        "Image changed, review upstream before updating the archive: " + url,
      );
    assets.push({
      id: hash(url),
      url,
      mime,
      sha256,
      base64: bytes.toString("base64"),
    });
  }
  return assets;
}
const assets = values.check
  ? JSON.parse(readFileSync(archive, "utf8"))
  : prepare();
validateReadingBundle(androidReadingBundle(assets), {
  sourceCatalog: androidReadingCatalog,
});
if (!values.check) {
  mkdirSync(dirname(archive), { recursive: true, mode: 0o700 });
  const temp = archive + ".tmp-" + process.pid;
  writeFileSync(temp, JSON.stringify(assets) + "\n", {
    mode: 0o600,
    flag: "wx",
  });
  renameSync(temp, archive);
}
console.log(JSON.stringify({ verifiedAndroidImages: assets.length, archive }));
