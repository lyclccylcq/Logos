import { useState } from "react";
import { api } from "../api.js";
import { useWorkspace } from "../context.jsx";
import { Badge, Button, ErrorNotice, Modal } from "../ui.jsx";
import { validInvite } from "./invites.js";

const date = (ms) => new Date(ms).toLocaleDateString("zh-CN");

export default function Members({ users, invites, refresh }) {
  const { notify } = useWorkspace();
  const [issued, setIssued] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [filter, setFilter] = useState("");
  const matches = users.filter((u) =>
    u.username.includes(filter.trim().toLowerCase()),
  );
  const link =
    issued &&
    issued.expiresAt > Date.now() &&
    !invites.some((i) => i.id === issued.id && !validInvite(i))
      ? new URL(
          "#/join?invite=" + encodeURIComponent(issued.code),
          new URL("./", window.location.href),
        ).href
      : "";
  async function act(fn) {
    setBusy(true);
    setError("");
    try {
      await fn();
      setConfirm(null);
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      notify("已复制到剪贴板");
    } catch {
      setError("请手动选择并复制邀请链接。");
    }
  }
  return (
    <div className="page admin-page">
      <div className="page-heading">
        <div>
          <h1>成员与邀请</h1>
          <p>成员通过一次性链接自行注册，使用独立的学习账号。</p>
        </div>
        <Button
          variant="primary"
          icon="plus"
          disabled={busy}
          onClick={() =>
            act(async () => setIssued(await api("account/invites", {})))
          }
        >
          创建邀请链接
        </Button>
      </div>
      {!confirm && <ErrorNotice message={error} />}
      {link && (
        <div className="panel admin-block issued-invite" role="status">
          <strong>仅显示本次邀请链接 · 7 天有效，限 1 人使用</strong>
          <code>{link}</code>
          <div className="admin-actions">
            <Button variant="primary" onClick={() => copy(link)}>
              复制邀请链接
            </Button>
            <Button onClick={() => copy(issued.code)}>仅复制邀请码</Button>
            <Button onClick={() => setIssued(null)}>收起链接</Button>
          </div>
        </div>
      )}
      <section className="panel admin-block">
        <header>
          <h2>小组成员 · {users.length}</h2>
          <input
            className="admin-search"
            type="search"
            placeholder="搜索用户名"
            aria-label="搜索用户名"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </header>
        {!matches.length && <p>没有匹配的成员。</p>}
        {matches.map((u) => (
          <div key={u.id} className="admin-row">
            <span className="workspace-avatar">
              {u.username[0].toUpperCase()}
            </span>
            <div>
              <strong>{u.username}</strong>
              <small>{date(u.createdAt)} 加入</small>
            </div>
            <Badge
              tone={
                u.role === "admin" ? "indigo" : u.disabled ? "neutral" : "green"
              }
            >
              {u.role === "admin" ? "管理员" : u.disabled ? "已停用" : "已启用"}
            </Badge>
            {u.role !== "admin" && (
              <Button
                disabled={busy}
                onClick={() => {
                  setError("");
                  setConfirm({
                    title:
                      (u.disabled ? "重新启用" : "停用") +
                      " @" +
                      u.username +
                      "？",
                    text: u.disabled
                      ? "成员可以用原账号重新登录，原有记录保留。"
                      : "该成员的登录会话将失效，原有学习记录保留。",
                    action: () =>
                      api("account/users", { id: u.id, disabled: !u.disabled }),
                  });
                }}
              >
                {u.disabled ? "重新启用" : "停用"}
              </Button>
            )}
          </div>
        ))}
      </section>
      <section className="panel admin-block account-invites">
        <header>
          <h2>邀请记录</h2>
          <small>最近 100 条</small>
        </header>
        {!invites.length && <p>还未创建过邀请。</p>}
        {invites.map((i) => (
          <div key={i.id} className="admin-row">
            <div>
              <strong>
                {date(i.createdAt)} 创建 · 已使用 {i.uses}/{i.maxUses} 次
              </strong>
              <small>
                {new Date(i.expiresAt).toLocaleString("zh-CN")} 到期
              </small>
            </div>
            <Badge tone={validInvite(i) ? "green" : "neutral"}>
              {i.revoked
                ? "已撤销"
                : i.uses >= i.maxUses
                  ? "已用完"
                  : validInvite(i)
                    ? "可使用"
                    : "已过期"}
            </Badge>
            {validInvite(i) && (
              <Button
                disabled={busy}
                onClick={() => {
                  setError("");
                  setConfirm({
                    title: "撤销这份邀请？",
                    text: "链接将立即失效，已注册的账号不受影响。",
                    action: async () => {
                      await api("account/invites/revoke", { id: i.id });
                      if (issued?.id === i.id) setIssued(null);
                    },
                  });
                }}
              >
                撤销
              </Button>
            )}
          </div>
        ))}
      </section>
      {confirm && (
        <Modal
          title={confirm.title}
          onClose={() => {
            if (!busy) setConfirm(null);
          }}
        >
          <div className="modal-body form-stack">
            <p>{confirm.text}</p>
            <ErrorNotice message={error} />
            <div className="modal-actions">
              <Button disabled={busy} onClick={() => setConfirm(null)}>
                取消
              </Button>
              <Button
                variant="primary"
                busy={busy}
                onClick={() => act(confirm.action)}
              >
                确认
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
