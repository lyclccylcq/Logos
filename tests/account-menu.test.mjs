import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";
import { parseHTML } from "linkedom";

test("members and admins have visible account actions in the header and settings", async (t) => {
  const { window } = parseHTML(
    "<html><body><div id='root'></div></body></html>",
  );
  const previous = { window: globalThis.window, document: globalThis.document };
  Object.assign(globalThis, { window, document: window.document });
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  });
  const { outputFiles } = await build({
    stdin: {
      loader: "jsx",
      resolveDir: process.cwd(),
      contents: `
        import { createRoot } from "react-dom/client";
        import { flushSync } from "react-dom";
        import { WorkspaceContext } from "./client/context.jsx";
        import AccountMenu from "./client/AccountMenu.jsx";
        import AccountPanel from "./client/AccountPanel.jsx";
        const root = createRoot(document.getElementById("root"));
        export const render = (value) => flushSync(() => root.render(
          <WorkspaceContext.Provider value={value}>
            <AccountMenu initial="L" />
            {value.config.multiUser && <AccountPanel />}
          </WorkspaceContext.Provider>
        ));
        export const click = (node) => flushSync(() => node.click());
        export const unmount = () => root.unmount();
      `,
    },
    bundle: true,
    format: "esm",
    write: false,
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const ui = await import(
    "data:text/javascript;base64," +
      Buffer.from(outputFiles[0].contents).toString("base64")
  );
  const find = (selector) => window.document.querySelector(selector);
  try {
    for (const role of ["user", "admin"]) {
      const actions = [];
      ui.render({
        config: { multiUser: true, user: { role, username: "fixture" } },
        state: { preferences: {} },
        openAccountDialog: (action) => actions.push(action),
      });
      for (const [label, action] of [
        ["切换账号", "switch"],
        ["退出登录", "logout"],
      ]) {
        const trigger = find(".account-trigger");
        assert.match(trigger.textContent, /账号/);
        assert.equal(trigger.getAttribute("aria-expanded"), "false");
        ui.click(trigger);
        assert.equal(trigger.getAttribute("aria-expanded"), "true");
        assert.match(find("#account-options").textContent, /fixture/);
        for (const target of ["#account-options", ".account-panel"]) {
          const button = [...find(target).querySelectorAll("button")].find(
            (b) => b.textContent.trim() === label,
          );
          assert.ok(button, target + " missing " + label);
          ui.click(button);
          assert.equal(actions.pop(), action);
        }
      }
    }
    ui.render({ config: {} });
    assert.equal(find(".account-trigger"), null);
    assert.equal(find('a[href="#/settings"]').textContent.trim(), "设置");
  } finally {
    ui.unmount();
  }
});
