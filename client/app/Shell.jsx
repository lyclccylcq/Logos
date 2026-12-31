import { useEffect, useLayoutEffect, useState } from "react";
import { applyTheme } from "./theme.js";
import { navigate, useWorkspace } from "../context.jsx";
import AccountMenu from "../account/AccountMenu.jsx";
import { Icon } from "../ui.jsx";
import Search from "./Search.jsx";

function useMedia(query) {
  const [matches, setMatches] = useState(
    () => window.matchMedia(query).matches,
  );
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    media.addEventListener("change", update);
    update();
    return () => media.removeEventListener("change", update);
  }, [query]);
  return matches;
}

export default function Shell({
  admin,
  route,
  navigation,
  home,
  docked,
  activeInterview,
  children,
}) {
  const { state, stats, config, action } = useWorkspace();
  const [searching, setSearching] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("logos:collapse-nav") === "1";
    } catch {
      return false;
    }
  });

  const isMobile = useMedia("(max-width: 480px)");
  const systemDark = useMedia("(prefers-color-scheme: dark)");
  const theme = state.preferences.theme;
  const dark = theme === "system" ? systemDark : theme === "dark";
  useEffect(() => {
    setMobileNav(false);
  }, [route, isMobile]);
  useEffect(() => {
    const keyboard = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (document.querySelector('[role="dialog"]') && !searching) return;
        setSearching((value) => !value);
      }
    };
    window.addEventListener("keydown", keyboard);

    return () => window.removeEventListener("keydown", keyboard);
  }, [searching]);
  useLayoutEffect(() => applyTheme(dark), [dark]);
  const name =
    state.preferences.displayName || config.user?.username || "个人工作区";
  const initial = Array.from(name)[0].toUpperCase();
  const title =
    navigation.find((item) => item[0] === route.page)?.[1] ||
    (route.page === "settings" ? "设置" : "AI 配置");
  const isDetail = ["library", "bank"].includes(route.page) && route.id;

  return (
    <>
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
              {id === "review" && (stats.dueCount ?? stats.due.length) > 0 && (
                <em>{stats.dueCount ?? stats.due.length}</em>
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
          {children}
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
      {searching && (
        <Search
          primary={config.javaUpPrimary}
          admin={admin}
          state={state}
          stats={stats}
          onClose={() => setSearching(false)}
        />
      )}
    </>
  );
}
