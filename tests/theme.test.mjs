import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";

const css = readFileSync(
  new URL("../client/styles/base.css", import.meta.url),
  "utf8",
).replace(/\s+/g, " ");
const shell = readFileSync(
  new URL("../client/styles/shell.css", import.meta.url),
  "utf8",
);

function palette(selector, source = css) {
  const block = source.split(selector + " {")[1].split("}")[0];
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*#([0-9a-f]{6});/gi)].map(
      ([, key, hex]) => [key, hex],
    ),
  );
}

function luminance(hex) {
  const [r, g, b] = hex.match(/../g).map((pair) => {
    const c = Number.parseInt(pair, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}
function contrast(a, b) {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const content =
  ":where(#main-content, .app-footer, .teacher-panel, .teacher-launch)";
for (const [name, selector] of [
  ["light", ":root"],
  ["dark", '[data-theme="dark"]'],
]) {
  const root = palette(selector);
  const page = palette(name === "light" ? content : selector + " " + content);

  test(
    name + " keeps reading text, controls and activity levels distinct",
    () => {
      for (const colors of [root, { ...page, bg: root["content-bg"] }]) {
        for (const bg of ["bg", "surface", "subtle", "hover", "accent-bg"]) {
          for (const fg of ["text", "muted", "secondary", "accent"]) {
            assert.ok(
              contrast(luminance(colors[fg]), luminance(colors[bg])) >= 4.5,
              fg + " on " + bg,
            );
          }
        }
        assert.ok(
          contrast(luminance(colors["on-accent"]), luminance(colors.accent)) >=
            4.5,
        );
      }
      let previous = 1;
      for (let i = 0; i <= 4; i++) {
        const ratio = contrast(
          luminance(root["level-" + i]),
          luminance(page.surface),
        );
        assert.ok(ratio > previous, "activity level " + i);
        previous = ratio;
      }
    },
  );

  test(
    name + " keeps the menu palette separate from neutral reading colors",
    () => {
      assert.equal(palette(".sidebar", shell)["accent-bg"], "6359cd");
      assert.equal(root.sidebar, name === "light" ? "262945" : "191c2f");
      assert.equal(root.accent, name === "light" ? "5d51c9" : "b5a8f4");
      for (const hex of [
        root["content-bg"],
        page.surface,
        page.text,
        page.accent,
      ]) {
        const rgb = hex.match(/../g).map((pair) => Number.parseInt(pair, 16));
        assert.ok(Math.max(...rgb) - Math.min(...rgb) <= 8, "#" + hex);
      }
    },
  );
}
