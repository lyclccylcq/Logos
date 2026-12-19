import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { ErrorNotice, Empty } from "../ui.jsx";
import Settings from "../account/Settings.jsx";
import Contributions from "../contributions/Contributions.jsx";
import { AdminLibrary } from "./Library.jsx";
import { AdminCards } from "./Cards.jsx";
import Overview from "./Overview.jsx";
import Members from "./Members.jsx";

export const adminMenu = [
  ["admin", "管理概览", "grid"],
  ["members", "成员与邀请", "members"],
  ["library", "资料管理", "book"],
  ["cards", "卡片管理", "layers"],
  ["contributions", "资料入库", "plus"],
];

function ConsoleData({ route }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const pending = useRef(null);
  const refresh = useCallback(async () => {
    pending.current?.abort();
    const request = new AbortController();
    pending.current = request;
    const { signal } = request;
    const read = (path) => api(path, undefined, { signal });
    setError("");
    try {
      const [users, invites, catalog] = await Promise.all([
        route.page !== "library" && read("account/users"),
        route.page !== "library" && read("account/invites"),
        route.page !== "members" && read("library"),
      ]);
      if (!signal.aborted) setData({ users, invites, catalog });
    } catch (error) {
      if (!signal.aborted) throw error;
    }
  }, [route.page]);
  const load = useCallback(
    () => refresh().catch((e) => setError(e.message)),
    [refresh],
  );
  useEffect(() => {
    load();
    // An invite may be used or revoked in a different browser.
    if (route.page !== "library") window.addEventListener("focus", load);
    return () => {
      pending.current?.abort();
      window.removeEventListener("focus", load);
    };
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
