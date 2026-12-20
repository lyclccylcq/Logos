import { useEffect, useRef, useState } from "react";
import { API_ORIGIN } from "../api.js";
import { useWorkspace } from "../context.jsx";
import { Button, ErrorNotice, Field, Icon, Modal } from "../ui.jsx";

export function AccountActions({ onSelect, disabled }) {
  const { config, openAccountDialog } = useWorkspace();
  function select(action) {
    onSelect?.();
    openAccountDialog(action);
  }
  return (
    <>
      {config.multiUser && (
        <Button
          icon="switch"
          disabled={disabled}
          onClick={() => select("switch")}
        >
          切换账号
        </Button>
      )}
      <Button
        icon="logout"
        disabled={disabled}
        onClick={() => select("logout")}
      >
        退出登录
      </Button>
    </>
  );
}

export default function AccountMenu({ initial }) {
  const { config } = useWorkspace();
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const trigger = useRef(null);
  const user = config.user;
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  useEffect(() => {
    if (!open) return;
    function outside(event) {
      if (!root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  if (!config.multiUser && !API_ORIGIN)
    return (
      <a
        className="toolbar-button quick-settings"
        href="#/settings"
        aria-label="设置"
        title="设置"
      >
        <Icon name="settings" size={17} />
        <span>设置</span>
      </a>
    );
  return (
    <div
      className="account-menu"
      ref={root}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") close();
      }}
    >
      <button
        className="toolbar-button account-trigger"
        aria-label="账号"
        ref={trigger}
        aria-expanded={open}
        aria-controls={open ? "account-options" : undefined}
        onClick={() => setOpen(!open)}
      >
        <span className="topbar-avatar" aria-hidden="true">
          {initial}
        </span>
        <span className="account-label">账号</span>
        <Icon name="down" size={14} />
      </button>
      {open && (
        <div
          className="account-options"
          id="account-options"
          role="group"
          aria-label="账号操作"
        >
          {user && (
            <div className="account-identity">
              <strong>{user.username}</strong>
              <small>{user.role === "admin" ? "管理员" : "受邀成员"}</small>
            </div>
          )}
          <a className="button" href="#/settings" onClick={close}>
            <Icon name="settings" size={16} />
            账号设置
          </a>
          <a className="button" href="#/ai" onClick={close}>
            <Icon name="cpu" size={16} />
            AI 配置
          </a>
          {user?.role !== "admin" && (
            <a className="button" href="#/contributions" onClick={close}>
              <Icon name="plus" size={16} />
              共建资料库
            </a>
          )}
          <AccountActions onSelect={close} />
        </div>
      )}
    </div>
  );
}

export function AccountDialog({ action, onClose, onSwitch }) {
  const { config, onLogout, flushDraft } = useWorkspace();
  const switching = action === "switch";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [discard, setDiscard] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      if (!discard && flushDraft.current) {
        try {
          await flushDraft.current();
        } catch {
          setDiscard(true);
          setError("草稿未能保存。请取消并检查草稿，或放弃未保存的修改继续。");
          return;
        }
      }
      if (switching)
        await onSwitch(data.get("username").trim(), data.get("password"));
      else onLogout();
    } catch (problem) {
      setError(
        problem.status ? problem.message : "暂时无法连接登录服务，请稍后重试。",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={switching ? "切换账号" : "退出登录"}
      onClose={() => !busy && onClose()}
    >
      <form className="modal-body account-dialog" onSubmit={submit}>
        <p>
          {switching ? (
            <>
              当前账号为 <strong>{config.user.username}</strong>
              。请先保存修改，切换后同一站点的其他标签页也会切换账号。
            </>
          ) : (
            <>
              确认退出 <strong>{config.user?.username || "当前账号"}</strong>{" "}
              吗？已保存的数据会保留。请先保存正在编辑的内容。
            </>
          )}
        </p>
        {switching && (
          <div className="form-stack">
            <Field label="另一个账号的用户名">
              <input
                name="username"
                autoComplete="username"
                required
                maxLength={32}
                readOnly={busy}
              />
            </Field>
            <Field label="密码">
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                maxLength={128}
                readOnly={busy}
              />
            </Field>
          </div>
        )}
        <ErrorNotice message={error} />
        <div className="modal-actions">
          <Button type="button" onClick={onClose} disabled={busy}>
            取消
          </Button>
          <Button type="submit" variant="primary" busy={busy}>
            {discard ? "放弃修改并继续" : switching ? "切换账号" : "退出登录"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
