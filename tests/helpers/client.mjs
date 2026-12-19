import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { setTimeout as delay } from "node:timers/promises";
import { build } from "esbuild";
import { parseHTML } from "linkedom";

// Each test owns its document, controller state and fetch implementation.
// Real network requests are never a fallback for an unhandled test URL.
export async function mountClient(
  t,
  contents,
  fetch = (path) => {
    throw new Error("Unexpected request " + path);
  },
) {
  const { window } = parseHTML(
    "<!doctype html><html><body><div id='root'></div></body></html>",
  );
  Object.defineProperty(window.document, "compatMode", { value: "CSS1Compat" });
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    fetch: globalThis.fetch,
  };
  Object.assign(globalThis, { window, document: window.document, fetch });
  let ui;
  t.after(() => {
    try {
      ui?.unmount();
    } finally {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete globalThis[key];
        else globalThis[key] = value;
      }
    }
  });
  const result = await build({
    stdin: {
      resolveDir: process.cwd(),
      loader: "jsx",
      contents: `
        import { createRoot } from "react-dom/client";
        import { flushSync } from "react-dom";
        import { WorkspaceContext } from "./client/context.jsx";
        const root = createRoot(document.getElementById("root"));
        export const unmount = () => root.unmount();
        export const click = (node) => flushSync(() => node.click());
        ${contents}
      `,
    },
    bundle: true,
    write: false,
    format: "cjs",
    platform: "node",
    jsx: "automatic",
    loader: { ".css": "empty" },
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const compiled = { exports: {} };
  new Function("require", "module", "exports", result.outputFiles[0].text)(
    createRequire(import.meta.url),
    compiled,
    compiled.exports,
  );
  ui = compiled.exports;
  const find = (selector) => document.querySelector(selector);
  async function until(get) {
    for (let n = 0; n < 400; n++) {
      const value = get();
      if (value) return value;
      await delay(5);
    }
    assert.fail("UI timeout " + document.body.textContent.slice(0, 200));
  }
  return { ui, window, find, until };
}
