import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";

const css = readFileSync(
  new URL("../client/styles/base.css", import.meta.url),
  "utf8",
);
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

for (const [name, selector] of [
  ["light", ":root"],
  ["dark", '[data-theme="dark"]'],
]) {
  test(
    name + " keeps reading text, controls and activity levels distinct",
    () => {
      const block = css.split(selector + " {")[1].split("}")[0];
      const values = Object.fromEntries(
        [...block.matchAll(/--([\w-]+):\s*#([0-9a-f]{6});/gi)].map(
          ([, key, hex]) => [key, luminance(hex)],
        ),
      );
      for (const bg of ["bg", "surface", "subtle", "hover", "accent-bg"]) {
        for (const fg of ["text", "muted", "secondary", "accent"]) {
          assert.ok(contrast(values[fg], values[bg]) >= 4.5, fg + " on " + bg);
        }
      }
      assert.ok(contrast(values["on-accent"], values.accent) >= 4.5);
      let previous = 1;
      for (let i = 0; i <= 4; i++) {
        const ratio = contrast(values["level-" + i], values.surface);
        assert.ok(ratio > previous, "activity level " + i);
        previous = ratio;
      }
    },
  );
}
