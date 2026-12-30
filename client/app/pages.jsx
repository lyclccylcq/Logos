import AdminConsole, { adminMenu } from "../admin/Console.jsx";
import Contributions from "../contributions/Contributions.jsx";
import { useEffect, useState } from "react";
import Dashboard from "../practice/Dashboard.jsx";
import Library from "../reading/Library.jsx";
import Practice from "../practice/Practice.jsx";
import { Review, Mistakes } from "../practice/Review.jsx";
import Interview from "../interview/Interview.jsx";
import Analytics from "../practice/Analytics.jsx";
import Settings from "../account/Settings.jsx";
import StudyHome from "../study/StudyHome.jsx";
import TeacherNotes from "../teacher/TeacherNotes.jsx";

const studyMenu = [
  ["home", "学习首页", "home", () => <StudyHome />],
  [
    "plan",
    "学习计划",
    "calendar",
    ({ query }) => (
      <StudyHome
        planning
        initialPath={query.get("path")}
        initialSubject={query.get("subject")}
      />
    ),
  ],
  [
    "library",
    "八股资料库",
    "book",
    ({ id, query }) => <Library pointId={id} query={query} />,
  ],
  [
    "bank",
    "面试题库",
    "questions",
    ({ id, query }) => <Library bank pointId={id} query={query} />,
  ],
  [
    "teacher",
    "AI 笔记",
    "notebook",
    (_, review) => <TeacherNotes review={review} />,
  ],
  ["contributions", "共建资料库", "plus", () => <Contributions />],
  ["overview", "练习总览", "grid", () => <Dashboard />],
  [
    "practice",
    "主动回忆",
    "practice",
    ({ id, query }) => <Practice questionId={id} query={query} />,
  ],
  [
    "interview",
    "模拟面试",
    "interview",
    ({ id, query }) => (
      <Interview key={id || query.toString()} sessionId={id} query={query} />
    ),
  ],
  ["review", "今日复习", "review", () => <Review />],
  ["mistakes", "错题与薄弱点", "mistakes", () => <Mistakes />],
  ["analytics", "学习分析", "chart", () => <Analytics />],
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

export function useRoute(admin, ready) {
  const [requested, setRequested] = useState(currentRoute);
  const navigation = admin ? adminMenu : studyMenu;
  const home = admin ? "admin" : "home";
  const allowed =
    ["settings", "ai"].includes(requested.page) ||
    navigation.some(([id]) => id === requested.page);
  useEffect(() => {
    function changed() {
      setRequested(currentRoute());
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", changed);
    return () => window.removeEventListener("hashchange", changed);
  }, []);
  useEffect(() => {
    if (!ready || allowed) return;
    window.history.replaceState(null, "", "#/" + home);
    setRequested(currentRoute());
  }, [ready, allowed, home, requested]);
  const route = allowed
    ? requested
    : { page: home, query: new URLSearchParams() };
  return { route, navigation, home, requested };
}

export function Page({ admin, route, review }) {
  if (admin) return <AdminConsole route={route} />;
  if (route.page === "settings" || route.page === "ai")
    return <Settings key={route.page} ai={route.page === "ai"} />;
  const [, , , render] = studyMenu.find(([id]) => id === route.page);
  return render(route, review);
}
