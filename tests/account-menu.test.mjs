import assert from "node:assert/strict";
import { test } from "node:test";
import { mountClient } from "./helpers/client.mjs";

test("multi-user sign-in and switching ask only for a username, only admins can forget this browser", async (t) => {
  const { ui, find, until, window } = await mountClient(
    t,
    `
      import AccessGate from "./client/account/AccessGate.jsx";
      import { AccountDialog } from "./client/account/AccountMenu.jsx";
      export const show = (action, role = 'user') => flushSync(() => root.render(
        action ? <WorkspaceContext.Provider value={{config: {multiUser: true, user: {role,username:"alice"}}}}>
          <AccountDialog key={action} action={action} />
        </WorkspaceContext.Provider> : <AccessGate />
      ));
    `,
    async (path) => {
      assert.equal(path, "/api/auth/options");
      return Response.json({
        multiUser: true,
        registration: "invite",
        login: "username",
      });
    },
  );
  window.location = { hash: "", pathname: "/Logos/" };
  const inputs = () =>
    [...window.document.querySelectorAll("input")].map((field) => field.name);
  ui.show();
  await until(() => find("input"));
  assert.deepEqual(inputs(), ["username"]);
  assert.match(find(".access-disclosure").textContent, /修改学习记录/);
  ui.click(find(".access-alternative"));
  assert.deepEqual(inputs(), ["username", "invite"]);
  ui.show("switch");
  assert.deepEqual(inputs(), ["username"]);
  ui.show("logout");
  assert.deepEqual(inputs(), []);
  ui.show("logout", "admin");
  assert.deepEqual(inputs(), ["forget"]);
  assert.equal(find("input").type, "checkbox");
  assert.match(find(".forget-device").textContent, /共用设备/);
});

test("an admin link hides the secret and preselects its intended user without consuming it", async (t) => {
  const requested = [];
  const { ui, find, window, until } = await mountClient(
    t,
    `
      import AccessGate from "./client/account/AccessGate.jsx";
      export const show = () => flushSync(() => root.render(<AccessGate />));
    `,
    async (path) => {
      requested.push(path);
      return Response.json({ multiUser: true });
    },
  );
  const token = "x".repeat(32);
  const location = {
    pathname: "/Logos/",
    hash: "#/join?invite=" + token + "&username=小张",
  };
  window.location = location;
  let replaced;
  window.history = {
    replaceState: (_state, _title, url) => {
      replaced = url;
    },
  };
  ui.show();
  const username = await until(() => find("input"));
  assert.equal(replaced, "/Logos/#/home");
  assert.equal(username.value, "小张");
  assert.match(username.outerHTML, /\breadonly\b/i);
  assert.equal(find("input[name=invite]"), null);
  assert.equal(find("input[type=password]"), null);
  assert.ok(!window.document.body.innerHTML.includes(token));
  assert.deepEqual(requested, ["/api/auth/options"]);
});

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
