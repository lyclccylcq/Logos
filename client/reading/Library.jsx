import { useEffect, useState } from "react";
import { useCatalog } from "./useCatalog.js";
import { navigate, useWorkspace } from "../context.jsx";
import { Button, ErrorNotice } from "../ui.jsx";
import CardLibrary from "../cards/CardLibrary.jsx";
import { relatedReading, readingSubject } from "../../shared/reading-entry.mjs";
import { isQuestion } from "../../shared/reading-tracks.mjs";
import { subjectUrl, readingUrl } from "./format.js";
import PrimaryCatalog from "./PrimaryCatalog.jsx";
import Catalog from "./Catalog.jsx";
import { Reader } from "./DeferredReading.jsx";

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
  const { state, setReading } = useWorkspace();
  const [search, setSearch] = useState("");
  const { catalog, legacyBackend, error, load, onProgress } = useCatalog();
  const view =
    query.get("view") ||
    (!bank &&
    !query.has("subject") &&
    catalog?.sources.some((s) => s.kind === "javaup" && s.available)
      ? "javaup"
      : "path");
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
    if (
      point &&
      !point.sharedBy &&
      catalog &&
      !catalog.javaUpPrimary &&
      view !== "cards"
    ) {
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
            {catalog?.javaUpPrimary
              ? "旧练习卡片与个人编辑已保留。主线课程请到 JavaUp 目录阅读。"
              : "这里是练习卡片。完整课程、系列原文和覆盖清单在学习资料库。"}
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
            {catalog?.javaUpPrimary ? "JavaUp 目录" : "学习基础与完整资料"}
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
        practice={query.get("try") === "1"}
        focusHeading={query.get("focus")}
        returnHeading={Number(query.get("at"))}
        resumeStep={Number(query.get("step"))}
        resumeTransfer={query.get("exercise") === "1"}
        fromId={query.get("from")}
        practicePart={Number(query.get("part"))}
        study={query.get("study") === "1"}
        viaId={query.get("via")}
        plan={state.studyPlan}
        onReading={setReading}
        catalog={catalog}
        onProgress={onProgress}
      />
    );
  if (catalog.javaUpPrimary)
    return <PrimaryCatalog bank={bank} catalog={catalog} query={query} />;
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
