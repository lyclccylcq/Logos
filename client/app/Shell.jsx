import { useEffect, useState } from "react";
import { useWorkspace } from "../context.jsx";
import AccountMenu from "../account/AccountMenu.jsx";
import { Icon } from "../ui.jsx";
import Search from "./Search.jsx";
import Menu from "./Menu.jsx";
import { useTypography } from "./ReaderOptions.jsx";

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

const primary = ["home", "library", "bank", "plan", "teacher"];
const practice = [
  "overview",
  "practice",
  "interview",
  "review",
  "mistakes",
  "analytics",
];
const labels = { home: "首页", library: "资料库" };
function Navigation({ admin, navigation, page, compact, stats, config }) {
  const items = new Map(navigation.map((item) => [item[0], item]));
  const groups = admin
    ? [navigation.map((item) => item[0])]
    : [primary, practice, ["contributions"]];
  items.set("settings", ["settings", "设置", "settings"]);
  items.set("ai", ["ai", "AI 配置", "cpu"]);
  const link = (id, icon = true) => {
    const [, text, name] = items.get(id);
    return (
      <a
        href={"#/" + id}
        key={id}
        aria-current={id === page ? "page" : undefined}
        aria-label={text}
      >
        {icon && <Icon name={name} size={17} />}{" "}
        {admin || icon ? text : labels[id] || text}
        {id === "review" && stats.due.length > 0 && <em>{stats.due.length}</em>}
        {id === "ai" && config.configured && (
          <span className="connected" title="密钥已配置" />
        )}
      </a>
    );
  };
  if (compact)
    return (
      <nav className="site-links compact" aria-label="主导航">
        <Menu label="导航菜单" trigger={<Icon name="menu" size={21} />}>
          {[...groups, ["settings", "ai"]].map((group) => (
            <div className="link-group" key={group[0]}>
              {group.map((id) => link(id))}
            </div>
          ))}
        </Menu>
      </nav>
    );
  return (
    <nav className="site-links" aria-label="主导航">
      {groups[0].map((id) => link(id, false))}
      {!admin && (
        <Menu label="练习" active={practice.includes(page)}>
          {practice.map((id) => link(id))}
        </Menu>
      )}
    </nav>
  );
}

export default function Shell({
  admin,
  route,
  navigation,
  home,
  docked,
  activeInterview,
  children,
  toolbar,
}) {
  const { state, stats, config, action } = useWorkspace();
  const [searching, setSearching] = useState(false);
  const small = useMedia("(max-width: 980px)");
  const systemDark = useMedia("(prefers-color-scheme: dark)");
  const theme = state.preferences.theme;
  const dark = theme === "system" ? systemDark : theme === "dark";
  const typography = useTypography();
  const { page, id } = route;
  const reading = !!(id && ["library", "bank"].includes(page));
  const focused = reading || activeInterview || !!(id && page === "practice");
  useEffect(() => {
    const keyboard = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (
          document.querySelector('[role="dialog"],dialog:modal') &&
          !searching
        )
          return;
        setSearching((value) => !value);
      }
    };
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  }, [searching]);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", dark ? "#191f1c" : "#fbfaf6");
  }, [dark]);
  const name =
    state.preferences.displayName || config.user?.username || "个人工作区";
  const initial = Array.from(name)[0].toUpperCase();
  const themeLabel = dark ? "切换到浅色模式" : "切换到深色模式";
  return (
    <>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        跳转至主要内容
      </a>
      <div
        className={
          "app-main" +
          (docked ? " teacher-open" : "") +
          (focused ? " focused" : "")
        }
        style={typography.style}
      >
        <header className="masthead">
          <div className="topbar">
            <a
              className="brand"
              href={"#/" + home}
              aria-label={admin ? "Logos 管理首页" : "Logos 学习首页"}
            >
              <img src="./mark.svg" alt="" width="36" height="36" />
              <span>Logos</span>
              {admin && <small>管理台</small>}
            </a>
            <Navigation
              admin={admin}
              navigation={navigation}
              compact={small || focused}
              page={page}
              stats={stats}
              config={config}
            />
            <div className="topbar-actions">
              <button
                className="toolbar-button topbar-search"
                aria-label="搜索知识与问题"
                title="搜索知识与问题"
                aria-keyshortcuts="Meta+k Control+k"
                onClick={() => setSearching(true)}
              >
                <Icon name="search" size={18} />
                <span>搜索</span>
                <kbd>{/Mac/i.test(navigator.platform) ? "⌘ K" : "Ctrl K"}</kbd>
              </button>
              {reading && typography.controls}
              <button
                className="toolbar-button theme-toggle"
                aria-label={themeLabel}
                title={themeLabel}
                onClick={() =>
                  action({
                    type: "preferences",
                    value: { theme: dark ? "light" : "dark" },
                  }).catch(() => {})
                }
              >
                <Icon name={dark ? "sun" : "moon"} size={18} />
              </button>
              <div className="teacher-slot" ref={toolbar} />
              <AccountMenu initial={initial} />
            </div>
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
        {!focused && (
          <footer className="app-footer">
            <span>Logos</span>
            {!admin && <a href="#/contributions">共建资料库</a>}
            <a href="#/settings">设置</a>
            <a href="#/ai">AI 配置</a>
            {admin && <span>资料预览不计入学习记录</span>}
          </footer>
        )}
      </div>
      {searching && (
        <Search
          admin={admin}
          state={state}
          stats={stats}
          onClose={() => setSearching(false)}
        />
      )}
    </>
  );
}
