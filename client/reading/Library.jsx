import { useEffect, useState } from "react";
import { api } from "../api.js";
import { navigate, useWorkspace } from "../context.jsx";
import { Button, ErrorNotice } from "../ui.jsx";
import CardLibrary from "../cards/CardLibrary.jsx";
import { relatedReading, readingSubject } from "../../shared/reading-entry.mjs";
import { isQuestion } from "../../shared/reading-tracks.mjs";
import { subjectUrl, readingUrl } from "./format.js";
import Catalog from "./Catalog.jsx";
import { Reader } from "./Reader.jsx";

function ReadingRedirect({ item }) {
  useEffect(() => {
    window.location.replace("#/" + readingUrl(item));
  }, [item]);
  return (
    <div className="page reading-page" role="status">
      正在打开完整学习资料…
    </div>
  );
}
export default function Library({ pointId, query, bank = false }) {
  const [legacyBackend, setLegacyBackend] = useState(false);
  const [catalog, setCatalog] = useState(null),
    [error, setError] = useState(""),
    [search, setSearch] = useState("");
  const { state, notify, setReading } = useWorkspace();
  const [attempt, setAttempt] = useState(0);
  const load = () => setAttempt((n) => n + 1);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setError("");
    api("library", undefined, { signal })
      .then((value) => {
        if (signal.aborted) return;
        setCatalog(value);
        setLegacyBackend(false);
      })
      .catch((e) => {
        if (signal.aborted) return;
        if ([404, 405].includes(e.status)) setLegacyBackend(true);
        else setError(e.message);
      });
    return () => controller.abort();
  }, [attempt]);
  const view = query.get("view") || "path";
  const subjectId = query.get("subject") || "java";
  useEffect(() => setSearch(""), [subjectId, view, bank]);
  const cardId =
    pointId && !pointId.startsWith("read-") && !pointId.startsWith("source-")
      ? pointId
      : undefined;
  if (legacyBackend)
    return (
      <>
        <div className="reading-legacy-notice reading-rollout-notice">
          <span>
            完整资料正在同步，可先查看已有练习；同步完成后可重新读取。
          </span>
          <Button onClick={load}>重新读取</Button>
        </div>
        <CardLibrary pointId={cardId} query={query} />
      </>
    );
  if (cardId || view === "cards") {
    const point = cardId && state.points.find((p) => p.id === cardId);
    const domainId =
      point && state.topics.find((t) => t.id === point.topicId)?.domainId;
    // Don't mount an editable card while deciding whether its old link redirects.
    if (point && !point.sharedBy && !catalog && !error && view !== "cards")
      return (
        <div role="status" className="page">
          正在定位学习资料…
        </div>
      );
    if (point && !point.sharedBy && catalog && view !== "cards") {
      const reading = relatedReading(point, catalog, domainId);
      const target =
        reading.primary.find((item) =>
          catalog.sources.some(
            (source) => source.id === item.sourceId && source.available,
          ),
        ) || reading.foundations[0];
      if (target) return <ReadingRedirect item={target} />;
    }
    return (
      <>
        <div className="reading-legacy-notice">
          <span>
            这里是练习卡片。完整课程、系列原文和覆盖清单在学习资料库。
          </span>
          <Button
            onClick={() =>
              navigate(
                point
                  ? subjectUrl(readingSubject(domainId) || "java")
                  : "library",
              )
            }
          >
            学习基础与完整资料
          </Button>
        </div>
        <CardLibrary pointId={pointId} query={query} />
      </>
    );
  }
  if (error && !catalog)
    return (
      <div className="page reading-page">
        <ErrorNotice message={error} />
        <Button onClick={load}>重新读取资料库</Button>
      </div>
    );
  if (!catalog)
    return (
      <div className="page reading-page reading-loading" role="status">
        正在读取八股资料库…
      </div>
    );
  if (pointId && pointId.startsWith("read-")) {
    const section =
      catalog.sections.find((item) => item.id === pointId) ||
      catalog.foundations?.find((item) => item.id === pointId);
    if (section && bank !== isQuestion(section))
      return <ReadingRedirect item={section} />;
  }
  if (pointId)
    return (
      <Reader
        key={pointId}
        id={pointId}
        bank={bank}
        archive={query.get("archive") === "1"}
        study={!bank && query.get("study") === "1"}
        plan={state.studyPlan}
        notify={notify}
        onReading={setReading}
        catalog={catalog}
        onProgress={(id, completed) =>
          setCatalog((value) => ({
            ...value,
            progress: [
              ...value.progress.filter((row) => row.id !== id),
              { id, completed, updatedAt: Date.now() },
            ],
          }))
        }
      />
    );
  return (
    <Catalog
      bank={bank}
      catalog={catalog}
      subjectId={subjectId}
      area={query.get("area")}
      chapter={query.get("chapter")}
      view={view}
      series={query.get("series")}
      search={search}
      setSearch={setSearch}
    />
  );
}
