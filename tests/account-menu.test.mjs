import assert from "node:assert/strict";
import { test } from "node:test";
import { mountClient } from "./helpers/client.mjs";

test("members and admins have visible account actions in the header and settings", async (t) => {
  const { ui, find } = await mountClient(
    t,
    `
        import AccountMenu from "./client/account/AccountMenu.jsx";
        import AccountPanel from "./client/account/AccountPanel.jsx";
        export const render = (value) => flushSync(() => root.render(
          <WorkspaceContext.Provider value={value}>
            <AccountMenu initial="L" />
            {value.config.multiUser && <AccountPanel />}
          </WorkspaceContext.Provider>
        ));
  `,
  );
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
});
