import { useState } from "react";
import { api } from "../api.js";
import { useWorkspace } from "../context.jsx";
import { Button, Field, ErrorNotice } from "../ui.jsx";
import { AccountActions } from "./AccountMenu.jsx";
export default function AccountPanel() {
  const { config, state, action, notify, onLogout } = useWorkspace();
  const [name, setName] = useState(state.preferences.displayName || "");
  const [password, setPassword] = useState(""),
    [next, setNext] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const admin = config.user?.role === "admin";
  async function act(callback) {
    setBusy(true);
    setError("");
    try {
      await callback();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel settings-section account-panel">
      <div className="account-heading">
        <div>
          <h2>我的账号 · {config.user.username}</h2>
          <p>
            {admin
              ? "管理员 · 负责小组成员与共享资料维护。"
              : "受邀成员 · 学习记录、笔记与 AI 配置独立保存。"}
          </p>
        </div>
        <div className="account-actions">
          <AccountActions disabled={busy} />
        </div>
      </div>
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
            onLogout();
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
      <ErrorNotice message={error} />
    </section>
  );
}
