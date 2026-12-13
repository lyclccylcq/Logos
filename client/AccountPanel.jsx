import { useEffect, useState } from "react";
import { api } from "./api.js";
import { useWorkspace } from "./context.jsx";
import { Button, Field, ErrorNotice } from "./ui.jsx";
export default function AccountPanel() {
  const { config, state, action, notify } = useWorkspace();
  const [name, setName] = useState(state.preferences.displayName || "");
  const [invites, setInvites] = useState([]),
    [users, setUsers] = useState([]),
    [issued, setIssued] = useState(null);
  const [password, setPassword] = useState(""),
    [next, setNext] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const inviteLink = issued
    ? new URL(
        "#/join?invite=" + encodeURIComponent(issued.code),
        new URL("./", window.location.href),
      ).href
    : "";
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      notify("已复制到剪贴板");
    } catch {
      setError("请手动选择并复制邀请链接或邀请码。");
    }
  }
  const admin = config.user?.role === "admin";
  async function refresh() {
    if (admin) {
      const [a, b] = await Promise.all([
        api("account/invites"),
        api("account/users"),
      ]);
      setInvites(a);
      setUsers(b);
    }
  }
  useEffect(() => {
    refresh().catch((e) => setError(e.message));
  }, []);
  async function act(callback) {
    setBusy(true);
    setError("");
    try {
      await callback();
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel settings-section account-panel">
      <h2>我的账号 · {config.user?.username}</h2>
      <p>
        {admin ? "管理员 · 可创建邀请和管理小组成员" : "受邀成员"}
        。学习记录、草稿、笔记与 AI 配置独立保存。
      </p>
      <form
        className="form-stack"
        onSubmit={(e) => {
          e.preventDefault();
          act(async () => {
            await action({ type: "preferences", value: { displayName: name } });
            notify("个人资料已保存");
          });
        }}
      >
        <Field
          label="工作区昵称"
          hint="留空时显示登录名。共享资料使用登录名署名。"
        >
          <input
            value={name}
            maxLength={32}
            autoComplete="nickname"
            onChange={(e) => setName(e.target.value)}
            placeholder={config.user.username}
          />
        </Field>
        <Button type="submit" busy={busy}>
          保存个人资料
        </Button>
      </form>
      <form
        className="form-stack"
        onSubmit={(e) => {
          e.preventDefault();
          act(async () => {
            await api("account/password", {
              oldPassword: password,
              newPassword: next,
            });
            setPassword("");
            setNext("");
            window.dispatchEvent(new Event("logos:lock"));
          });
        }}
      >
        <h3>修改密码</h3>
        <p>修改后，所有已登录设备都需要重新登录。</p>
        <Field label="原密码">
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Field label="新密码">
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={10}
            maxLength={128}
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
        </Field>
        <Button type="submit" busy={busy}>
          修改密码
        </Button>
      </form>
      {admin && (
        <div className="account-invites">
          <h3>邀请注册</h3>
          <p>
            把链接发给受邀成员，由对方设置用户名和密码。链接 7
            天有效，每个链接只能注册一个账号。
          </p>
          <Button
            busy={busy}
            onClick={() =>
              act(async () => setIssued(await api("account/invites", {})))
            }
          >
            创建邀请链接
          </Button>
          {issued && (
            <div className="issued-invite">
              <p>链接仅显示一次，请私下发送给受邀者。</p>
              <code>{inviteLink}</code>
              <Button variant="primary" onClick={() => copy(inviteLink)}>
                复制邀请链接
              </Button>
              <Button onClick={() => copy(issued.code)}>仅复制邀请码</Button>
            </div>
          )}
          {invites.map((i) => (
            <div className="account-list-row" key={i.id}>
              <span>
                {i.uses}/{i.maxUses} 次 ·{" "}
                {new Date(i.expiresAt).toLocaleDateString()} 到期
                {i.revoked ? " · 已撤销" : ""}
              </span>
              <Button
                disabled={busy || i.revoked || i.uses >= i.maxUses}
                onClick={() =>
                  act(async () => {
                    await api("account/invites/revoke", { id: i.id });
                    if (issued?.id === i.id) setIssued(null);
                  })
                }
              >
                撤销
              </Button>
            </div>
          ))}
          <h3>小组成员</h3>
          {users.map((u) => (
            <div className="account-list-row" key={u.id}>
              <span>
                {u.username} ·{" "}
                {u.role === "admin" ? "管理员" : u.disabled ? "已停用" : "成员"}
              </span>
              {u.id !== config.user.id && u.id !== "owner" && (
                <Button
                  disabled={busy}
                  onClick={() =>
                    act(() =>
                      api("account/users", { id: u.id, disabled: !u.disabled }),
                    )
                  }
                >
                  {u.disabled ? "重新启用" : "停用"}
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
      <ErrorNotice message={error} />
    </section>
  );
}
