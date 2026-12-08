import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { copyFile, mkdir } from "node:fs/promises";

const root = new URL("../", import.meta.url);
await mkdir(new URL("dist/", root), { recursive: true });
await build({
  absWorkingDir: fileURLToPath(root),
  entryPoints: ["client/main.jsx"],
  outfile: "dist/app.js",
  bundle: true,
  minify: true,
  jsx: "automatic",
  target: ["es2022"],
  define: { "process.env.NODE_ENV": '"production"' },
});
for (const file of ["index.html", "mark.svg"]) {
  await copyFile(
    new URL("public/" + file, root),
    new URL("dist/" + file, root),
  );
}
