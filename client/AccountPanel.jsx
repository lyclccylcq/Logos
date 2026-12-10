import { useEffect, useState } from "react";
import { api } from "./api.js";
import { useWorkspace } from "./context.jsx";
import { Button, Field, ErrorNotice } from "./ui.jsx";
export default function AccountPanel() {
  const { config } = useWorkspace();
  const [invites, setInvites] = useState([]),
    [users, setUsers] = useState([]),
    [issued, setIssued] = useState(null);
  const [password, setPassword] = useState(""),
    [next, setNext] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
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
            默认邀请码 7
            天有效，仅可注册一个账号；撤销不会删除已注册成员的数据。
          </p>
          <Button
            busy={busy}
            onClick={() =>
              act(async () => setIssued(await api("account/invites", {})))
            }
          >
            创建邀请码
          </Button>
          {issued && (
            <div className="issued-invite">
              <p>邀请码仅显示一次，请复制后交给受邀者。</p>
              <code>{issued.code}</code>
              <Button
                onClick={() =>
                  navigator.clipboard
                    .writeText(issued.code)
                    .catch(() => setError("请手动复制邀请码。"))
                }
              >
                复制邀请码
              </Button>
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
                  act(() => api("account/invites/revoke", { id: i.id }))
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
