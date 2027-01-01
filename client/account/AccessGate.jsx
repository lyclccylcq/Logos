import { useEffect, useRef, useState } from "react";
import {
  API_ORIGIN,
  activeAccountId,
  authOptions,
  hasSavedSession,
  restoreSession,
  signIn,
  registerAccount,
  sessionKey,
  signOut,
  switchAccount,
  syncSavedSession,
} from "../api.js";
import { usernameHint } from "../../shared/account.mjs";
import { Button, Field, Icon } from "../ui.jsx";

function invited() {
  const [path, query] = window.location.hash.split("?");
  if (path !== "#/join") return null;
  const params = new URLSearchParams(query);
  const code = params.get("invite")?.slice(0, 200);
  return code
    ? { code, username: params.get("username")?.slice(0, 32) || "" }
    : null;
}

export default function AccessGate({ app: App }) {
  const [options, setOptions] = useState(null);
  const [accountId, setAccountId] = useState(null);
  const requestId = useRef(0);
  const confirmNoteLeave = useRef(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [invitation, setInvitation] = useState(invited);
  const [username, setUsername] = useState("");
  const [gatewayPassword, setGatewayPassword] = useState("");
  const [manualCode, setManualCode] = useState(null);
  const joining = options?.multiUser && (invitation || manualCode !== null);
  const target = invitation?.username;
  useEffect(() => {
    const join = (event) => {
      if (event && confirmNoteLeave.current?.changed(event)) return;
      const link = invited();
      if (!link) return;
      window.history.replaceState(
        null,
        "",
        window.location.pathname + "#/home",
      );
      setInvitation(link);
      setManualCode(null);
      setUsername("");
      setError("");
    };
    join();
    window.addEventListener("hashchange", join);
    return () => window.removeEventListener("hashchange", join);
  }, []);
  function lock() {
    requestId.current++;
    setAccountId(null);
    setChecking(false);
    setBusy(false);
    setUsername("");
    setGatewayPassword("");
    setManualCode(null);
    setError("");
  }
  function logout(forgetDevice = false, keepLink = false) {
    if (accountId !== activeAccountId()) return;
    const revoke = signOut(forgetDevice);
    lock();
    if (!keepLink) setInvitation(null);
    if (!options?.multiUser) setUsername("logos");
    window.history.replaceState(null, "", "#/home");
    const id = requestId.current;
    revoke.catch((error) => {
      if (id === requestId.current && error.status !== 401)
        setError(
          forgetDevice
            ? "本机已退出，未能确认授权是否移除。请在其他设备的账号设置里检查。"
            : "本机已退出，未能确认服务器会话是否已撤销。",
        );
    });
  }
  function enterWorkspace(session) {
    window.history.replaceState(
      null,
      "",
      session.user?.role === "admin" ? "#/admin" : "#/home",
    );
    window.scrollTo(0, 0);
    setAccountId(activeAccountId());
  }
  async function initialize(changed = false) {
    const id = ++requestId.current;
    setChecking(true);
    setError("");
    try {
      const value = await authOptions();
      if (id !== requestId.current) return;
      setOptions(value);
      if (!value.multiUser) setUsername("logos");
      if (!value.multiUser && !API_ORIGIN) setAccountId(activeAccountId());
      else if (hasSavedSession()) {
        const session = await restoreSession();
        if (id !== requestId.current || !session) return;
        if (changed) enterWorkspace(session);
        else setAccountId(activeAccountId());
      }
    } catch (e) {
      if (id !== requestId.current) return;
      setError(e.message);
      setAccountId(null);
    } finally {
      if (id === requestId.current) setChecking(false);
    }
  }
  useEffect(() => {
    const sync = (event) => {
      if (event.key !== null && event.key !== sessionKey) return;
      if (!syncSavedSession()) return;
      lock();
      if (hasSavedSession()) initialize(true);
      else window.history.replaceState(null, "", "#/home");
    };
    window.addEventListener("logos:authentication-required", lock);
    window.addEventListener("storage", sync);
    initialize();
    return () => {
      window.removeEventListener("logos:authentication-required", lock);
      window.removeEventListener("storage", sync);
    };
  }, []);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const id = ++requestId.current;
    setBusy(true);
    setError("");
    try {
      const session = joining
        ? await registerAccount(
            target || username.trim(),
            invitation?.code || manualCode.trim(),
            Boolean(target),
          )
        : await signIn(username.trim(), gatewayPassword);
      if (id !== requestId.current) return;
      setUsername("");
      setGatewayPassword("");
      setManualCode(null);
      setInvitation(null);
      if (session.user?.role === "admin" || joining) enterWorkspace(session);
      else setAccountId(activeAccountId());
    } catch (e) {
      if (id === requestId.current)
        setError(
          e.status || e.name === "Error"
            ? e.message
            : "暂时无法连接登录服务，请重试。",
        );
    } finally {
      if (id === requestId.current) setBusy(false);
    }
  }
  if (checking)
    return (
      <main className="access-screen" role="status">
        正在恢复登录…
      </main>
    );
  if (accountId && options?.multiUser && invitation)
    return (
      <main className="access-screen">
        <section className="access-card">
          <h1>已登录 Logos</h1>
          <p>
            使用{target ? " @" + target + " 的登录链接" : "新邀请"}
            前，请先保存正在编辑的内容并退出当前账号。
          </p>
          <div className="form-stack">
            <Button
              variant="primary"
              busy={busy}
              onClick={() => setInvitation(null)}
            >
              继续使用当前账号
            </Button>
            <Button busy={busy} onClick={() => logout(false, true)}>
              退出并使用{target ? "登录链接" : "邀请"}
            </Button>
          </div>
        </section>
      </main>
    );
  if (accountId)
    return (
      <App
        key={accountId}
        confirmNoteLeave={confirmNoteLeave}
        onLogout={logout}
        onSwitch={async (name) => {
          if (accountId !== activeAccountId()) return;
          enterWorkspace(await switchAccount(name));
        }}
      />
    );
  return (
    <main className="access-screen">
      <section className="access-card" aria-labelledby="access-title">
        <div className="access-brand">
          <img src="./mark.svg" alt="" width="32" height="32" />
          Logos
        </div>
        <h1 id="access-title">
          {target ? "登录管理台" : joining ? "受邀加入 Logos" : "欢迎回来"}
        </h1>
        <p>
          {target
            ? "确认后，此浏览器将获得管理台访问权限。请只在自己的设备上继续。"
            : joining
              ? "选择一个用户名，以后在任何设备上都能用它登录。"
              : options?.multiUser
                ? "普通成员在任何设备上输入用户名即可登录。"
                : "登录后继续学习。"}
        </p>
        {options?.multiUser && !target && (
          <p className="access-disclosure">
            知道用户名的人都能查看和修改学习记录，也能使用该账号的 AI 额度。
          </p>
        )}
        {!options ? (
          <>
            <p role="alert" className="access-error">
              {error}
            </p>
            <Button onClick={() => initialize()}>重新连接</Button>
          </>
        ) : (
          <form className="form-stack" onSubmit={submit}>
            <Field
              label="用户名"
              hint={joining && !target ? usernameHint : undefined}
            >
              <input
                name="username"
                autoFocus={options.multiUser && !target}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                readOnly={busy || Boolean(target)}
                required
                maxLength={32}
                value={target || username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </Field>
            {!options.multiUser && (
              <Field label="网关密码">
                <input
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  autoFocus
                  required
                  maxLength={128}
                  value={gatewayPassword}
                  onChange={(e) => setGatewayPassword(e.target.value)}
                />
              </Field>
            )}
            {joining && !invitation && (
              <Field label="邀请码">
                <input
                  name="invite"
                  required
                  maxLength={200}
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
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
              {target
                ? "授权并登录"
                : joining
                  ? "加入并进入工作台"
                  : "进入工作台"}
              {!busy && <Icon name="chevron" size={16} />}
            </Button>
            {options.multiUser && (
              <button
                type="button"
                className="access-alternative"
                disabled={busy}
                onClick={() => {
                  setManualCode(joining ? null : "");
                  setInvitation(null);
                  setUsername("");
                  setError("");
                }}
              >
                {joining ? "返回登录" : "使用邀请码加入"}
              </button>
            )}
          </form>
        )}
        {options?.multiUser && !joining && (
          <details className="access-help">
            <summary>首次使用？</summary>
            <p>
              新成员请打开管理员发来的邀请链接，或用邀请码加入。已有账号无需再次注册。管理员需使用已授权的浏览器。
            </p>
          </details>
        )}
      </section>
    </main>
  );
}
