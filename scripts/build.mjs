import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const configuredOrigin = process.env.LOGOS_API_ORIGIN || "";
if (configuredOrigin) {
  const origin = new URL(configuredOrigin);
  if (origin.protocol !== "https:" || origin.origin !== configuredOrigin)
    throw new Error("LOGOS_API_ORIGIN must be an HTTPS origin without a path.");
}
await mkdir(new URL("dist/", root), { recursive: true });
await build({
  absWorkingDir: fileURLToPath(root),
  entryPoints: ["client/main.jsx"],
  outdir: "dist",
  entryNames: "app",
  chunkNames: "assets/[name]-[hash]",
  format: "esm",
  splitting: true,
  bundle: true,
  minify: true,
  jsx: "automatic",
  target: ["es2022"],
  assetNames: "assets/[name]-[hash]",
  loader: { ".woff2": "file", ".woff": "file", ".ttf": "file" },
  define: {
    "process.env.NODE_ENV": '"production"',
    __LOGOS_API_ORIGIN__: JSON.stringify(configuredOrigin),
  },
});
const html = await readFile(new URL("public/index.html", root), "utf8");
await writeFile(new URL("dist/index.html", root), html.replace(
  "__LOGOS_CONNECT_SRC__", "'self'" + (configuredOrigin ? " " + configuredOrigin : ""),
));
for (const file of ["mark.svg"]) {
  await copyFile(
    new URL("public/" + file, root),
    new URL("dist/" + file, root),
  );
}
