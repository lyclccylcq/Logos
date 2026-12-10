import { useEffect, useState } from "react";
import {
  API_ORIGIN,
  authOptions,
  hasSavedSession,
  restoreSession,
  signIn as authenticate,
  registerAccount,
  signOut,
  syncSavedSession,
} from "./api.js";
import { Button, Field } from "./ui.jsx";
export default function AccessGate({ children }) {
  const [options, setOptions] = useState(null),
    [unlocked, setUnlocked] = useState(false);
  const [checking, setChecking] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [username, setUsername] = useState("logos"),
    [password, setPassword] = useState(""),
    [invite, setInvite] = useState("");
  const [register, setRegister] = useState(false);
  async function initialize() {
    setChecking(true);
    setError("");
    try {
      const value = await authOptions();
      setOptions(value);
      if (!value.multiUser && !API_ORIGIN) setUnlocked(true);
      else if (hasSavedSession()) setUnlocked(Boolean(await restoreSession()));
      else setUnlocked(false);
    } catch (e) {
      setError(e.message);
      setUnlocked(false);
    } finally {
      setChecking(false);
    }
  }
  useEffect(() => {
    const lock = () => {
      setUnlocked(false);
      setPassword("");
      setRegister(false);
    };
    const logout = () => {
      setUnlocked(false);
      setBusy(true);
      signOut()
        .catch(() => {})
        .finally(() => {
          lock();
          if (hasSavedSession()) initialize();
          setBusy(false);
        });
    };
    const sync = (event) => {
      if (event.key?.startsWith("logos:access-session:v1:")) {
        setUnlocked(false);
        syncSavedSession();
        initialize();
      }
    };
    window.addEventListener("logos:authentication-required", lock);
    window.addEventListener("logos:lock", logout);
    window.addEventListener("storage", sync);
    initialize();
    return () => {
      window.removeEventListener("logos:authentication-required", lock);
      window.removeEventListener("logos:lock", logout);
      window.removeEventListener("storage", sync);
    };
  }, []);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (register)
        await registerAccount(username.trim(), password, invite.trim());
      else await authenticate(username.trim(), password);
      setPassword("");
      setInvite("");
      setRegister(false);
      setUnlocked(true);
    } catch (e) {
      setError(e.message);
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
        <span className="access-eyebrow">共享知识，独立学习</span>
        <h1 id="access-title">
          {register ? "受邀加入 Logos" : "欢迎回到 Logos"}
        </h1>
        <p>
          {register
            ? "使用管理员提供的邀请码，创建自己的学习账号。"
            : "登录后继续学习。登录状态保留 30 天，可随时退出。"}
        </p>
        {!options ? (
          <>
            <p role="alert" className="access-error">
              {error}
            </p>
            <Button onClick={initialize}>重新连接</Button>
          </>
        ) : (
          <form className="form-stack" onSubmit={submit}>
            <Field
              label="用户名"
              hint={
                register
                  ? "3–32 位字母、数字、下划线或短横线，以字母开头。"
                  : undefined
              }
            >
              <input
                name="username"
                autoComplete="username"
                required
                maxLength={32}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </Field>
            <Field label="密码" hint={register ? "10–128 个字符。" : undefined}>
              <input
                name="password"
                type="password"
                autoComplete={register ? "new-password" : "current-password"}
                autoFocus
                required
                minLength={register ? 10 : 1}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            {register && (
              <Field label="邀请码">
                <input
                  name="invite"
                  required
                  maxLength={200}
                  value={invite}
                  onChange={(e) => setInvite(e.target.value)}
                  autoComplete="off"
                />
              </Field>
            )}
            {error && (
              <p className="access-error" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" variant="primary" busy={busy}>
              {register ? "注册并进入" : "进入工作台"}
            </Button>
            {options.multiUser && (
              <Button
                type="button"
                onClick={() => {
                  setRegister(!register);
                  setUsername("");
                  setPassword("");
                  setError("");
                }}
              >
                {register ? "已有账号，返回登录" : "使用邀请码注册"}
              </Button>
            )}
          </form>
        )}
        <div className="access-footnote">学习记录和 AI 配置按账户独立保存</div>
      </section>
    </main>
  );
}
