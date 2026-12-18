import AdminConsole, { adminMenu } from "./AdminConsole.jsx";
import Contributions from "./Contributions.jsx";
import React, {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createRoot } from "react-dom/client";
import { WorkspaceContext, navigate } from "./context.jsx";
import { api } from "./api.js";
import AccessGate from "./AccessGate.jsx";
import AccountMenu, { AccountDialog } from "./AccountMenu.jsx";
import {
  indexWorkspace,
  learningStats,
  searchWorkspace,
} from "../shared/learning.mjs";
import { Icon, Button, Empty, ErrorNotice, Modal, Stage } from "./ui.jsx";
import Dashboard from "./Dashboard.jsx";
import Library from "./Library.jsx";
import Practice, { Feedback, Review, Mistakes } from "./Practice.jsx";
import Interview from "./Interview.jsx";
import Analytics from "./Analytics.jsx";
import Settings from "./Settings.jsx";
import StudyHome from "./StudyHome.jsx";
import Teacher from "./Teacher.jsx";
import TeacherNotes, { useTeacherReview } from "./TeacherNotes.jsx";
import "./styles.css";
import "./study.css";
import "./admin.css";
import "./teacher.css";

const studyMenu = [
  ["home", "学习首页", "home"],
  ["plan", "学习计划", "calendar"],
  ["library", "八股资料库", "book"],
  ["teacher", "AI 笔记", "notebook"],
  ["contributions", "共建资料库", "plus"],
  ["overview", "练习总览", "grid"],
  ["practice", "主动回忆", "practice"],
  ["interview", "模拟面试", "interview"],
  ["review", "今日复习", "review"],
  ["mistakes", "错题与薄弱点", "mistakes"],
  ["analytics", "学习分析", "chart"],
];
function currentRoute() {
  const [path, query = ""] = (window.location.hash.slice(1) || "/home").split(
    "?",
  );
  const parts = path.split("/").filter(Boolean);
  return {
    page: parts[0] || "home",
    id: parts[1],
    query: new URLSearchParams(query),
  };
}
class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <div className="boot-screen">
          <Empty
            icon="alert"
            title="页面未能正常显示"
            action={
              <Button onClick={() => window.location.reload()}>重新加载</Button>
            }
          >
            已保存的学习记录可以在重新加载后恢复。
          </Empty>
        </div>
      );
    return this.props.children;
  }
}
function Search({ state, stats, admin, onClose }) {
  const index = stats?.index || indexWorkspace(state);
  const [query, setQuery] = useState("");
  const [reading, setReading] = useState([]);
  useEffect(() => {
    let active = true;
    if (!query.trim()) {
      setReading([]);
      return;
    }
    const timer = setTimeout(
      () =>
        api("library/search?q=" + encodeURIComponent(query.trim()))
          .then((value) => {
            if (active) setReading(value.slice(0, 8));
          })
          .catch(() => {
            if (active) setReading([]);
          }),
      200,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);
  const found = searchWorkspace(state, query);
  function open(path) {
    onClose();
    navigate(path);
  }
  return (
    <Modal title="搜索知识与问题" onClose={onClose} wide>
      <div className="global-search-input">
        <Icon name="search" size={20} />
        <input
          aria-label="全局搜索"
          placeholder="搜索知识点、面试问题或技术名词…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <div className="global-search-results">
        {reading.length > 0 && (
          <>
            <div className="search-group-label">八股资料正文</div>
            {reading.map((section) => (
              <button
                key={section.id}
                onClick={() => open("library/" + section.id)}
              >
                <Icon name="book" size={18} />
                <div>
                  <strong>{section.title}</strong>
                  <small>{section.sourceTitle}</small>
                </div>
                <Icon name="chevron" size={13} />
              </button>
            ))}
          </>
        )}
        <div className="search-group-label">
          {query ? "知识点" : "浏览知识点"}
        </div>
        {found.points.slice(0, 6).map((point) => (
          <button
            key={point.id}
            onClick={() => open((admin ? "cards/" : "library/") + point.id)}
          >
            <Icon name="book" size={18} />
            <div>
              <strong>{point.title}</strong>
              <small>{index.context(point.id).domain?.name}</small>
            </div>
            {!admin && <Stage value={stats.points.get(point.id).stage} />}
            <Icon name="chevron" size={13} />
          </button>
        ))}
        {query && found.questions.length > 0 && (
          <>
            <div className="search-group-label">面试问题</div>
            {found.questions.slice(0, 5).map((question) => (
              <button
                key={question.id}
                onClick={() =>
                  open(
                    admin
                      ? "cards/" + question.pointId
                      : "practice/" + question.id,
                  )
                }
              >
                <Icon name="practice" size={18} />
                <div>
                  <strong>{question.text}</strong>
                </div>
                <Icon name="chevron" size={13} />
              </button>
            ))}
          </>
        )}
        {!found.points.length && !found.questions.length && !reading.length && (
          <Empty icon="search" title="没有找到相关内容">
            试试中文概念或英文技术名称。
          </Empty>
        )}
      </div>
      <div className="search-modal-footer">
        按 Esc 关闭<span>⌘ K 随时搜索</span>
      </div>
    </Modal>
  );
}

function App({ onLogout, onSwitch }) {
  const [state, setState] = useState(null);
  const [config, setConfig] = useState(null);
  const [route, setRoute] = useState(currentRoute);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [searching, setSearching] = useState(false);
  const [accountDialog, openAccountDialog] = useState("");
  const flushDraft = useRef(null);
  const [assessment, setAssessment] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("logos:collapse-nav") === "1";
    } catch {
      return false;
    }
  });
  const [teacherOpen, setTeacherOpen] = useState(false);
  const [reading, setReading] = useState(null);
  const [isMobile, setIsMobile] = useState(
    () => window.matchMedia("(max-width: 480px)").matches,
  );
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const theme = state?.preferences.theme;
  const dark = theme === "system" ? systemDark : theme === "dark";
  const admin = config?.user?.role === "admin";
  const navigation = admin ? adminMenu : studyMenu;
  const home = admin ? "admin" : "home";
  const stats = useMemo(
    () => (state && config && !admin ? learningStats(state) : null),
    [state, admin, config],
  );
  const allowed =
    ["settings", "ai"].includes(route.page) ||
    navigation.some(([id]) => id === route.page);
  useEffect(() => {
    if (!config || allowed) return;
    window.history.replaceState(null, "", "#/" + home);
    setRoute(currentRoute());
  }, [config, allowed, home, route.page]);
  const setWorkspace = useCallback(
    (next) =>
      setState((previous) =>
        !previous || next.revision >= previous.revision ? next : previous,
      ),
    [],
  );
  const notify = useCallback((message) => setToast(message), []);
  const review = useTeacherReview(notify);
  const refresh = useCallback(async () => {
    setError("");
    try {
      const [workspace, ai] = await Promise.all([
        api("workspace"),
        api("config"),
      ]);
      setWorkspace(workspace);
      setConfig(ai);
    } catch (error) {
      setError(error.message);
    }
  }, []);
  const action = useCallback(async (body) => {
    try {
      const saved = await api("action", body);
      setWorkspace(saved);
      return saved;
    } catch (error) {
      notify(error.message);
      throw error;
    }
  }, []);
  useEffect(() => {
    refresh();
  }, []);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 480px)");
    const update = () => setIsMobile(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    const handler = () => {
      setRoute(currentRoute());
      setMobileNav(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", handler);
    const keyboard = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (document.querySelector('[role="dialog"]') && !searching) return;
        setSearching((value) => !value);
      }
    };
    window.addEventListener("keydown", keyboard);
    const focus = () => {
      api("workspace")
        .then(setWorkspace)
        .catch(() => {});
    };
    window.addEventListener("focus", focus);
    return () => {
      window.removeEventListener("hashchange", handler);
      window.removeEventListener("keydown", keyboard);
      window.removeEventListener("focus", focus);
    };
  }, [searching]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(""), 4200);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystemDark(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  if (!state || !config)
    return (
      <div className="boot-screen">
        <img src="./mark.svg" alt="" width="44" height="44" />
        <h1>Logos</h1>
        {error ? (
          <ErrorNotice message={error} retry={refresh} />
        ) : (
          <>
            <span className="spinner" />
            <p>正在打开工作台…</p>
          </>
        )}
      </div>
    );
  const name =
    state.preferences.displayName || config.user?.username || "个人工作区";
  const initial = Array.from(name)[0].toUpperCase();
  const title =
    navigation.find((item) => item[0] === route.page)?.[1] ||
    (route.page === "settings" ? "设置" : "AI 配置");
  const isDetail = route.page === "library" && route.id;
  const activeInterview =
    !admin &&
    route.page === "interview" &&
    state.sessions.some(
      (item) => item.id === route.id && item.status === "active",
    );
  const showTeacher =
    !admin &&
    !activeInterview &&
    !["teacher", "settings", "ai", "contributions"].includes(route.page);
  const docked =
    teacherOpen &&
    showTeacher &&
    (isDetail || (route.page === "practice" && route.id));
  const value = {
    state,
    stats,
    config,
    setConfig,
    setWorkspace,
    action,
    notify,
    onLogout,
    openAccountDialog,
    flushDraft,
    showAssessment: setAssessment,
    setReading,
  };
  let page;
  if (admin) {
    page = <AdminConsole route={allowed ? route : { page: "admin" }} />;
  } else {
    switch (route.page) {
      case "home":
      case "plan":
        page = <StudyHome planning={route.page === "plan"} />;
        break;
      case "contributions":
        page = <Contributions />;
        break;
      case "teacher":
        page = <TeacherNotes review={review} />;
        break;
      case "overview":
        page = <Dashboard />;
        break;
      case "library":
        page = <Library pointId={route.id} query={route.query} />;
        break;
      case "practice":
        page = <Practice questionId={route.id} query={route.query} />;
        break;
      case "interview":
        page = (
          <Interview
            key={route.id || route.query.toString()}
            sessionId={route.id}
            query={route.query}
          />
        );
        break;
      case "review":
        page = <Review />;
        break;
      case "mistakes":
        page = <Mistakes />;
        break;
      case "analytics":
        page = <Analytics />;
        break;
      case "settings":
        page = <Settings key="settings" />;
        break;
      case "ai":
        page = <Settings key="ai" ai />;
        break;
      default:
        page = (
          <div className="page">
            <Empty
              title="这个页面暂时没有内容"
              action={
                <Button onClick={() => navigate("home")}>返回学习首页</Button>
              }
            />
          </div>
        );
    }
  }
  return (
    <WorkspaceContext.Provider value={value}>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        跳转至主要内容
      </a>
      {mobileNav && (
        <div className="nav-backdrop" onClick={() => setMobileNav(false)} />
      )}
      <aside
        id="main-nav"
        className={
          "sidebar " +
          (mobileNav ? "is-open " : "") +
          (collapsed ? "is-collapsed" : "")
        }
        inert={isMobile && !mobileNav ? true : undefined}
      >
        <a
          className="brand"
          href={"#/" + home}
          aria-label={admin ? "Logos 管理首页" : "Logos 学习首页"}
          onClick={() => setMobileNav(false)}
        >
          <img src="./mark.svg" alt="" width="31" height="31" />
          <span>Logos</span>
          <span className="brand-caption">
            {admin ? "管理台" : config.multiUser ? "小组版" : "个人版"}
          </span>
        </a>
        <button
          className="workspace-selector"
          title="打开设置"
          onClick={() => {
            setMobileNav(false);
            navigate("settings");
          }}
        >
          <span className="workspace-avatar">{initial}</span>
          <div>
            <strong>{name}</strong>
            <small>
              {admin
                ? "管理员"
                : config.multiUser
                  ? "个人工作区"
                  : "技术面试准备"}
            </small>
          </div>
          <Icon name="chevron" size={13} />
        </button>
        <div className="nav-label">{admin ? "小组管理" : "学习空间"}</div>
        <nav aria-label="主导航">
          {navigation.map(([id, text, icon]) => (
            <a
              href={"#/" + id}
              onClick={() => setMobileNav(false)}
              aria-label={text}
              title={text}
              key={id}
              className={"nav-item " + (route.page === id ? "active" : "")}
              aria-current={route.page === id ? "page" : undefined}
            >
              <Icon name={icon} size={19} />
              <span>{text}</span>
              {id === "review" && stats.due.length > 0 && (
                <em>{stats.due.length}</em>
              )}
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <a
            className={
              "nav-item " + (route.page === "settings" ? "active" : "")
            }
            href="#/settings"
            onClick={() => setMobileNav(false)}
            aria-label="设置"
            title="设置"
          >
            <Icon name="settings" size={18} />
            <span>设置</span>
          </a>
          <a
            className={"nav-item " + (route.page === "ai" ? "active" : "")}
            href="#/ai"
            onClick={() => setMobileNav(false)}
            aria-label="AI 配置"
            title="AI 配置"
          >
            <Icon name="cpu" size={18} />
            <span>AI 配置</span>
            <span
              className={
                "connection-dot " + (config.configured ? "connected" : "")
              }
              title={config.configured ? "密钥已配置" : "示例模式"}
            />
          </a>
          <div className="sidebar-profile">
            <span className="profile-avatar">
              {admin ? <Icon name="shield" size={16} /> : "我"}
            </span>
            <div>
              <strong>{admin ? "受邀小组" : "我的学习旅程"}</strong>
              <small>{admin ? "个人记录相互独立" : "后端数据库保存"}</small>
            </div>
            {!admin && <Icon name="shield" size={16} />}
          </div>
        </div>
      </aside>
      <div className={"app-main" + (docked ? " teacher-open" : "")}>
        <header className="topbar">
          <button
            className="icon-button nav-toggle"
            aria-controls="main-nav"
            aria-expanded={!collapsed}
            aria-label={collapsed ? "展开左侧菜单" : "收起左侧菜单"}
            title={collapsed ? "展开左侧菜单" : "收起左侧菜单"}
            onClick={() => {
              setCollapsed(!collapsed);
              try {
                localStorage.setItem(
                  "logos:collapse-nav",
                  collapsed ? "0" : "1",
                );
              } catch {}
            }}
          >
            <Icon name="sidebar" size={19} />
          </button>
          <button
            className="toolbar-button mobile-menu"
            aria-label="打开导航菜单"
            aria-expanded={mobileNav}
            onClick={() => setMobileNav(!mobileNav)}
          >
            <Icon name="menu" />
            菜单
          </button>
          <div className="topbar-breadcrumb">
            <span className="topbar-home">{name}</span>
            <Icon name="chevron" size={12} />
            <span className="topbar-title">{title}</span>
            {isDetail && (
              <>
                <Icon name="chevron" size={12} />
                <span className="detail-crumb">
                  {stats?.index.points.get(route.id)?.title ||
                    (route.id.startsWith("source-") ? "来源全文" : "章节阅读")}
                </span>
              </>
            )}
          </div>
          <div className="topbar-actions">
            <button
              className="toolbar-button topbar-search"
              aria-label="搜索知识与问题"
              aria-keyshortcuts="Meta+k Control+k"
              onClick={() => setSearching(true)}
            >
              <Icon name="search" size={17} />
              <span>
                搜索<span className="toolbar-detail">知识与问题</span>
              </span>
              <kbd>{/Mac/i.test(navigator.platform) ? "⌘ K" : "Ctrl K"}</kbd>
            </button>
            <button
              className="toolbar-button"
              aria-label={dark ? "切换到浅色模式" : "切换到深色模式"}
              onClick={() =>
                action({
                  type: "preferences",
                  value: { theme: dark ? "light" : "dark" },
                }).catch(() => {})
              }
            >
              <Icon name={dark ? "sun" : "moon"} size={17} />
              <span>
                {dark ? "浅色" : "深色"}
                <span className="toolbar-detail">模式</span>
              </span>
            </button>
            <AccountMenu initial={initial} />
          </div>
        </header>
        {config.preview && !admin && (
          <div className="reading-preview-banner">
            本地预览 · 此处笔记保存在本机，正式学习请使用线上工作台。
          </div>
        )}
        <main
          id="main-content"
          tabIndex={-1}
          className={activeInterview ? "room-main" : ""}
        >
          {page}
        </main>
        {!activeInterview && !isDetail && (
          <footer className="app-footer">
            <span>Logos</span>
            {!admin && <p>Understand deeply. Answer confidently.</p>}
            <span>
              <Icon name="shield" size={12} />
              {admin ? "资料预览不计入学习记录" : "学习记录已保存至后端"}
            </span>
          </footer>
        )}
      </div>
      {!admin && (
        <Teacher
          route={route}
          reading={reading}
          available={showTeacher}
          open={teacherOpen}
          setOpen={setTeacherOpen}
          docked={docked}
          review={review}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <Icon name="check" size={17} />
          {toast}
          <button
            className="icon-button"
            aria-label="关闭提示"
            onClick={() => setToast("")}
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      )}
      {accountDialog && (
        <AccountDialog
          action={accountDialog}
          onSwitch={onSwitch}
          onClose={() => openAccountDialog("")}
        />
      )}
      {searching && (
        <Search
          admin={admin}
          state={state}
          stats={stats}
          onClose={() => setSearching(false)}
        />
      )}
      {assessment && (
        <Modal title="回答与评估详情" onClose={() => setAssessment(null)} wide>
          <div className="modal-body assessment-modal">
            <h3>{assessment.text}</h3>
            <Feedback attempt={assessment} />
          </div>
        </Modal>
      )}
    </WorkspaceContext.Provider>
  );
}
createRoot(document.getElementById("root")).render(
  <ErrorBoundary>
    <AccessGate app={App} />
  </ErrorBoundary>,
);
