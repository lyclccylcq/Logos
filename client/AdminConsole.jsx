import { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";
import { useWorkspace, navigate } from "./context.jsx";
import { Icon, Badge, Button, ErrorNotice, Empty, Modal } from "./ui.jsx";
import Settings from "./Settings.jsx";
import Contributions from "./Contributions.jsx";
import { AdminLibrary, AdminCards } from "./AdminLibrary.jsx";

export const adminMenu = [
  ["admin", "管理概览", "grid"],
  ["members", "成员与邀请", "members"],
  ["library", "资料管理", "book"],
  ["cards", "卡片管理", "layers"],
  ["contributions", "资料入库", "plus"],
];
const date = (ms) => new Date(ms).toLocaleDateString("zh-CN");
const validInvite = (i) =>
  !i.revoked && i.uses < i.maxUses && i.expiresAt > Date.now();

function Overview({ catalog, users, invites }) {
  const { state } = useWorkspace();
  const members = users.filter((u) => u.role !== "admin");
  const active = members.filter((u) => !u.disabled).length;
  const issued = invites.filter(validInvite).length;
  const available = catalog.sources.filter((s) => s.available);
  const additions = available.filter((s) => s.kind === "community");
  const missing = catalog.sources.length - available.length;
  const review = additions.filter((s) => !s.manual && !s.classification).length;
  const subjects = catalog.subjects
    .map((s) => ({
      ...s,
      lessons: catalog.foundations.filter((item) => item.subjectId === s.id)
        .length,
      sections: catalog.sections.filter((item) => item.subjectId === s.id)
        .length,
    }))
    .sort((a, b) => b.lessons + b.sections - a.lessons - a.sections);
  const peak = Math.max(1, ...subjects.map((s) => s.sections + s.lessons));
  const metrics = [
    [
      "members",
      "已启用成员",
      active,
      "共 " + members.length + " 名普通成员",
      "members",
    ],
    [
      "book",
      "可读原文",
      available.length,
      "目录共 " + catalog.sections.length + " 节",
      "library",
    ],
    [
      "plus",
      "小组补充",
      additions.length,
      "已发布到共享库",
      "library?scope=group",
    ],
    [
      "layers",
      "知识点",
      state.points.length,
      state.questions.length + " 道配套题目",
      "cards",
    ],
  ];
  return (
    <div className="page admin-page">
      <div className="page-heading">
        <div>
          <h1>管理概览</h1>
          <p>管理受邀成员，核对共享资料的收录与分类。</p>
        </div>
        <Button
          variant="primary"
          icon="plus"
          onClick={() => navigate("contributions")}
        >
          添加资料
        </Button>
      </div>
      <section className="panel admin-metrics" aria-label="小组概况">
        {metrics.map(([icon, label, n, detail, path]) => (
          <a key={label} href={"#/" + path}>
            <div>
              <Icon name={icon} size={17} />
              {label}
            </div>
            <strong>{n.toLocaleString()}</strong>
            <small>{detail}</small>
          </a>
        ))}
      </section>
      <div className="admin-grid">
        <section className="panel admin-block">
          <header>
            <h2>知识库分布</h2>
            <a href="#/library">
              全部分类 <Icon name="chevron" size={14} />
            </a>
          </header>
          <div className="admin-legend">
            <span>原文章节</span>
            <span>基础课程</span>
          </div>
          {subjects.slice(0, 7).map((s) => (
            <a
              className="admin-bar"
              key={s.id}
              href={"#/library?subject=" + s.id}
              title={
                s.title +
                " · " +
                s.sections +
                " 个原文章节 · " +
                s.lessons +
                " 节基础课程"
              }
            >
              <span>{s.title}</span>
              <div>
                <i style={{ width: (100 * s.sections) / peak + "%" }} />
                <i style={{ width: (100 * s.lessons) / peak + "%" }} />
              </div>
              <b>{s.lessons + s.sections}</b>
            </a>
          ))}
        </section>
        <div className="admin-stack">
          <section className="panel admin-block">
            <header>
              <h2>资料核对</h2>
            </header>
            {[
              ["待核对的自动分类", review, "review"],
              ["正文未就绪", missing, "missing"],
              [
                "补充资料缺图",
                additions.filter((s) => s.unavailableFigures > 0).length,
                "figures",
              ],
            ].map(([name, count, scope]) => (
              <a
                className="admin-line"
                key={scope}
                href={"#/library?scope=" + scope}
              >
                <span>{name}</span>
                <Badge tone={count ? "amber" : "neutral"}>{count} 篇</Badge>
                <Icon name="chevron" size={14} />
              </a>
            ))}
          </section>
          <section className="panel admin-block">
            <header>
              <h2>成员邀请</h2>
              <Icon name="members" />
            </header>
            <p>
              {issued
                ? "最近 100 条邀请中有 " + issued + " 条仍可使用。"
                : "最近的邀请中没有可用链接。"}
            </p>
            <Button icon="plus" onClick={() => navigate("members")}>
              管理邀请
            </Button>
          </section>
        </div>
      </div>
    </div>
  );
}

function Members({ users, invites, refresh }) {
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

function ConsoleData({ route }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    setError("");
    const [users, invites, catalog] = await Promise.all([
      route.page !== "library" && api("account/users"),
      route.page !== "library" && api("account/invites"),
      route.page !== "members" && api("library"),
    ]);
    setData({ users, invites, catalog });
  }, [route.page]);
  const load = useCallback(
    () => refresh().catch((e) => setError(e.message)),
    [refresh],
  );
  useEffect(() => {
    load();
    if (route.page === "library") return;
    // An invite may be used or revoked in a different browser.
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [load, route.page]);
  if (!data)
    return (
      <div className="page" role="status">
        {error ? (
          <ErrorNotice message={error} retry={load} />
        ) : (
          "正在读取管理数据…"
        )}
      </div>
    );
  return (
    <>
      {error && <ErrorNotice message={error} retry={load} />}
      {route.page === "members" ? (
        <Members {...data} refresh={refresh} />
      ) : route.page === "library" ? (
        <AdminLibrary {...data} route={route} refresh={refresh} />
      ) : (
        <Overview {...data} />
      )}
    </>
  );
}

export default function AdminConsole({ route }) {
  switch (route.page) {
    case "settings":
    case "ai":
      return <Settings key={route.page} ai={route.page === "ai"} />;
    case "contributions":
      return <Contributions />;
    case "cards":
      return <AdminCards id={route.id} />;
    case "library":
    case "members":
    case "admin":
      return <ConsoleData key={route.page} route={route} />;
    default:
      return <Empty title="页面不可用" />;
  }
}
