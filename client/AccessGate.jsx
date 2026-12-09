import { useEffect, useState } from "react";
import {
  API_ORIGIN,
  hasSavedSession,
  restoreSession,
  setAuthentication,
  signIn as authenticate,
  signOut,
} from "./api.js";
import { Button, Field, Icon } from "./ui.jsx";

export default function AccessGate({ children }) {
  const [unlocked, setUnlocked] = useState(!API_ORIGIN);
  const [username, setUsername] = useState("logos");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(
    Boolean(API_ORIGIN && hasSavedSession()),
  );
  const [resumeFailed, setResumeFailed] = useState(false);
  async function resume() {
    setChecking(true);
    setError("");
    setResumeFailed(false);
    try {
      setUnlocked(Boolean(await restoreSession()));
    } catch (error) {
      if (error.status !== 401) {
        setResumeFailed(true);
        setError("暂时无法连接工作台，登录状态已保留。请检查网络后重试。");
      }
    } finally {
      setChecking(false);
    }
  }
  useEffect(() => {
    const lock = () => {
      setAuthentication();
      setUnlocked(false);
      setResumeFailed(false);
      setPassword("");
    };
    const logout = () => {
      setUnlocked(false);
      setChecking(true);
      signOut()
        .catch(() => {})
        .finally(() => {
          lock();
          setChecking(false);
        });
    };
    const sync = (event) => {
      if (
        event.key?.startsWith("logos:access-session:v1:") &&
        event.newValue === null
      )
        lock();
    };
    window.addEventListener("logos:authentication-required", lock);
    window.addEventListener("logos:lock", logout);
    window.addEventListener("storage", sync);
    if (API_ORIGIN && hasSavedSession()) resume();
    return () => {
      window.removeEventListener("logos:authentication-required", lock);
      window.removeEventListener("logos:lock", logout);
      window.removeEventListener("storage", sync);
    };
  }, []);
  async function signIn(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await authenticate(username.trim(), password);
      setPassword("");
      setUnlocked(true);
    } catch (error) {
      setAuthentication();
      setError(
        error.status ? error.message : "暂时无法连接工作台，请检查网络后重试。",
      );
    } finally {
      setBusy(false);
    }
  }
  if (checking)
    return (
      <main className="access-screen" role="status">
        正在恢复登录…
      </main>
    );
  if (unlocked) return children;
  return (
    <main className="access-screen">
      <section className="access-card" aria-labelledby="access-title">
        <img src="./mark.svg" alt="" width="44" height="44" />
        <span className="access-eyebrow">个人学习空间</span>
        <h1 id="access-title">欢迎回到 Logos</h1>
        <p>登录后，继续你的学习与练习。登录状态保留 30 天，可随时退出。</p>
        {resumeFailed ? (
          <>
            <p className="access-error" role="alert">
              {error}
            </p>
            <Button variant="primary" onClick={resume}>
              重新连接
            </Button>
            <Button
              onClick={() => {
                setAuthentication();
                setResumeFailed(false);
                setError("");
              }}
            >
              使用其他登录
            </Button>
          </>
        ) : (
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
            {error && (
              <p className="access-error" id="access-error" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" variant="primary" disabled={busy}>
              {busy ? "正在登录…" : "进入工作台"}
            </Button>
          </form>
        )}
        <div className="access-footnote">
          <Icon name="shield" size={15} />
          学习记录安全保存在云端
        </div>
      </section>
    </main>
  );
}
