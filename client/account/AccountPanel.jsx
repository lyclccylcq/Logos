import { useState } from "react";
import { useWorkspace } from "../context.jsx";
import { Button, Field, ErrorNotice } from "../ui.jsx";
import { AccountActions } from "./AccountMenu.jsx";
export default function AccountPanel() {
  const { config, state, action, notify } = useWorkspace();
  const [name, setName] = useState(state.preferences.displayName || "");
  const [error, setError] = useState(""),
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
              : "在任何设备上输入这个用户名，都能读写本账号的学习记录、笔记和 AI 配置。"}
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
      <ErrorNotice message={error} />
    </section>
  );
}
