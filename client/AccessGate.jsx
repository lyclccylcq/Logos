import { useEffect, useState } from "react";
import { API_ORIGIN, api, setAuthentication } from "./api.js";
import { Button, Field, Icon } from "./ui.jsx";

export default function AccessGate({ children }) {
  const [unlocked, setUnlocked] = useState(!API_ORIGIN);
  const [username, setUsername] = useState("logos");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const lock = () => {
      setAuthentication();
      setUnlocked(false);
    };
    window.addEventListener("logos:authentication-required", lock);
    window.addEventListener("logos:lock", lock);
    return () => {
      window.removeEventListener("logos:authentication-required", lock);
      window.removeEventListener("logos:lock", lock);
    };
  }, []);
  async function signIn(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      setAuthentication(username.trim(), password);
      await api("health");
      setPassword("");
      setUnlocked(true);
    } catch (error) {
      setAuthentication();
      setError(
        error.status
          ? error.message
          : "暂时无法连接工作台，请检查网络后重试。",
      );
    } finally {
      setBusy(false);
    }
  }
  if (unlocked) return children;
  return (
    <main className="access-screen">
      <section className="access-card" aria-labelledby="access-title">
        <img src="./mark.svg" alt="" width="44" height="44" />
        <span className="access-eyebrow">个人学习空间</span>
        <h1 id="access-title">欢迎回到 Logos</h1>
        <p>登录后，继续你的学习与练习。</p>
        <form className="form-stack" onSubmit={signIn}>
          <Field label="用户名">
            <input
              name="username"
              autoComplete="username"
              required
              maxLength={128}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </Field>
          <Field label="密码">
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              autoFocus
              required
              maxLength={256}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-describedby={error ? "access-error" : undefined}
            />
          </Field>
          {error && <p className="access-error" id="access-error" role="alert">{error}</p>}
          <Button type="submit" variant="primary" disabled={busy}>
            {busy ? "正在登录…" : "进入工作台"}
          </Button>
        </form>
        <div className="access-footnote">
          <Icon name="shield" size={15} />学习记录安全保存在云端
        </div>
      </section>
    </main>
  );
}
