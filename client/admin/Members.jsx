import { useState } from "react";
import { api } from "../api.js";
import { normalizeUsername } from "../../shared/account.mjs";
import { useWorkspace } from "../context.jsx";
import { Badge, Button, ErrorNotice, Icon } from "../ui.jsx";
import IssuedLink from "../account/IssuedLink.jsx";
import MemberDialog from "./MemberDialog.jsx";
import { validInvite } from "./invites.js";

const date = (ms) => new Date(ms).toLocaleDateString("zh-CN");
const time = (ms) =>
  new Date(ms).toLocaleString("zh-CN", {
    dateStyle: "short",
    timeStyle: "short",
  });
const actions = {
  "user.joined": "通过邀请加入",
  "user.disabled": "停用成员",
  "user.enabled": "重新启用成员",
  "user.reset": "移除所有授权",
  "user.renamed": "修改用户名",
  "user.link": "补发登录链接",
  "invite.created": "创建邀请",
  "invite.revoked": "撤销邀请",
  "client.created": "授权应用",
  "client.revoked": "撤销应用授权",
};

function MemberList({ users, open }) {
  const [filter, setFilter] = useState("");
  const [status, setStatus] = useState("");
  const matches = users.filter(
    (user) =>
      user.username.includes(normalizeUsername(filter)) &&
      (!status || Boolean(user.disabled) === (status === "disabled")),
  );
  return (
    <>
      <div className="admin-filters member-filters">
        <label>
          <Icon name="search" size={16} />
          <input
            type="search"
            placeholder="搜索用户名"
            aria-label="搜索用户名"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </label>
        <select
          aria-label="成员状态"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">全部状态</option>
          <option value="active">已启用</option>
          <option value="disabled">已停用</option>
        </select>
      </div>
      {!matches.length && <p>没有匹配的成员，请调整搜索条件。</p>}
      {matches.map((u) => (
        <div key={u.id} className="admin-row member-row">
          <span className="workspace-avatar" aria-hidden="true">
            {Array.from(u.username)[0].toUpperCase()}
          </span>
          <div>
            <strong>{u.username}</strong>
            <small>
              {date(u.createdAt)} 加入 · {u.devices} 个浏览器 · {u.sessions}{" "}
              个会话
            </small>
          </div>
          <Badge
            tone={
              u.role === "admin" ? "indigo" : u.disabled ? "neutral" : "green"
            }
          >
            {u.role === "admin" ? "管理员" : u.disabled ? "已停用" : "已启用"}
          </Badge>
          {u.role !== "admin" ? (
            <Button
              aria-label={"管理 " + u.username}
              onClick={() => open("manage", u)}
            >
              管理
            </Button>
          ) : (
            <span className="admin-self">本人</span>
          )}
        </div>
      ))}
    </>
  );
}

function InviteList({ invites, open }) {
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const rows = onlyAvailable ? invites.filter(validInvite) : invites;
  return (
    <>
      <header>
        <small>可用邀请和最近 100 条记录 · 链接仅在生成时显示</small>
        <label className="invite-toggle">
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => setOnlyAvailable(e.target.checked)}
          />
          只看可用
        </label>
      </header>
      {!rows.length && (
        <p>{onlyAvailable ? "当前没有可用链接。" : "尚未创建过邀请。"}</p>
      )}
      {rows.map((i) => (
        <div key={i.id} className="admin-row">
          <div>
            <strong>
              {i.username ? "@" + i.username + " 的登录链接" : "成员邀请"} ·{" "}
              {i.id.slice(0, 6)}
            </strong>
            <small>
              已使用 {i.uses}/{i.maxUses} 次 · {time(i.createdAt)} 创建 ·{" "}
              {time(i.expiresAt)} 到期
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
            <Button onClick={() => open("revoke", null, i)}>撤销</Button>
          )}
        </div>
      ))}
    </>
  );
}

function Activity({ events }) {
  return (
    <>
      <small>最近 100 条管理操作</small>
      {!events.length && <p>暂无操作记录。</p>}
      {events.map((event) => (
        <div key={event.id} className="admin-row">
          <div>
            <strong>
              {actions[event.action] || event.action} ·{" "}
              {event.action.startsWith("invite.") ||
              event.action === "user.joined"
                ? event.target.slice(0, 6)
                : event.target}
            </strong>
            <small>
              {event.actor}
              {event.client && " · 通过 " + event.client}
            </small>
          </div>
          <small>{time(event.createdAt)}</small>
        </div>
      ))}
    </>
  );
}

export default function Members({ users, invites, events, refresh }) {
  const { notify } = useWorkspace();
  const [tab, setTab] = useState("users");
  const [issued, setIssued] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(null);
  const active = users.filter((u) => !u.disabled && u.role === "user").length;
  const available = invites.filter(validInvite).length;
  const visible =
    issued && !invites.some((i) => i.id === issued.id && !validInvite(i));

  function open(type, user, invite) {
    setError("");
    setDialog({ type, user, invite });
  }
  async function submit(action, data) {
    const id = dialog.user?.id;
    setBusy(true);
    setError("");
    try {
      switch (action) {
        case "invite":
          setIssued(
            await api("admin/v1/invites", {
              days: Number(data.get("days")),
              maxUses: Number(data.get("maxUses")),
            }),
          );
          setTab("invites");
          break;
        case "link":
          setIssued(await api("admin/users/login-link", { id }));
          break;
        case "revoke":
          await api("admin/v1/invites/revoke", { id: dialog.invite.id });
          if (issued?.id === dialog.invite.id) setIssued(null);
          notify("邀请已撤销");
          break;
        case "rename":
          await api("admin/v1/users/rename", {
            id,
            username: data.get("username"),
          });
          notify("用户名已保存");
          break;
        case "reset":
          await api("admin/v1/users/reset", { id });
          notify("已移除所有登录授权");
          break;
        case "enable":
        case "disable":
          await api("admin/v1/users/status", {
            id,
            disabled: action === "disable",
          });
          notify(
            action === "disable" ? "已停用成员" : "已启用成员，请补发登录链接",
          );
          break;
      }
      setDialog(null);
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="page admin-page members-page">
      <div className="page-heading">
        <div>
          <h1>成员与邀请</h1>
          <p>
            {active} 名已启用成员 · {available} 条可用邀请
          </p>
        </div>
        <Button
          variant="primary"
          icon="plus"
          disabled={busy}
          onClick={() => open("invite")}
        >
          创建邀请链接
        </Button>
      </div>
      {!dialog && <ErrorNotice message={error} />}
      {visible && (
        <IssuedLink
          key={issued.id}
          issued={issued}
          close={() => setIssued(null)}
          busy={busy}
          revoke={() => open("revoke", null, issued)}
        />
      )}
      <section className="panel admin-block">
        <div className="member-tabs" role="group" aria-label="成员管理视图">
          {[
            ["users", "小组成员", "members"],
            ["invites", "邀请记录", "mail"],
            ["events", "操作记录", "clock"],
          ].map(([key, label, icon]) => (
            <button
              key={key}
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
            >
              <Icon name={icon} size={16} />
              {label}
            </button>
          ))}
        </div>
        {tab === "users" ? (
          <MemberList users={users} open={open} />
        ) : tab === "invites" ? (
          <InviteList invites={invites} open={open} />
        ) : (
          <Activity events={events} />
        )}
      </section>
      {dialog && (
        <MemberDialog
          dialog={dialog}
          close={() => {
            setDialog(null);
            setError("");
          }}
          submit={submit}
          error={error}
          busy={busy}
        />
      )}
    </div>
  );
}
