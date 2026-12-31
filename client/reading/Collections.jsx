import { useState } from "react";
import { navigate } from "../context.jsx";
import { Button, Empty } from "../ui.jsx";
import { characters } from "./format.js";

export function SourceCollection({ catalog, bank }) {
  const repositories = [
    ...new Set(catalog.sources.map((source) => source.repository)),
  ];
  return (
    <div className="reading-source-collection">
      {repositories.map((repository) => (
        <section key={repository}>
          <h2>{repository.split("/").at(-1)}</h2>
          <p>
            {repository} ·{" "}
            {
              catalog.sources.find((source) => source.repository === repository)
                .rights
            }
          </p>
          {catalog.sources
            .filter((s) => s.repository === repository)
            .map((source) => (
              <button
                key={source.id}
                onClick={() =>
                  navigate(
                    (bank ? "bank/" : "library/") + "source-" + source.id,
                  )
                }
                disabled={!source.available}
              >
                <div>
                  <strong>{source.title}</strong>
                  <small>
                    {source.sectionIds.length} 节 ·{" "}
                    {source.partial
                      ? "分区选读"
                      : characters(source.retainedCharacters)}
                  </small>
                </div>
                <span>
                  {source.available
                    ? source.sample
                      ? "作者试读 ↗"
                      : source.kind === "handbook" || source.partial
                        ? "阅读选文 ↗"
                        : "阅读整篇 ↗"
                    : "正文待导入"}
                </span>
              </button>
            ))}
        </section>
      ))}
    </div>
  );
}
export function SeriesCollection({ catalog, selected, bank }) {
  if (!catalog.series?.length) return <Empty title="专题目录尚未同步" />;
  return (
    <div className="reading-series-collection">
      {(catalog.series || [])
        .filter((series) => !selected || series.id === selected)
        .map((series) => (
          <section key={series.id}>
            <h2>{series.title}</h2>
            <p>{series.description}</p>
            <ol>
              {series.sourceIds.map((id, index) => {
                const source = catalog.sources.find((s) => s.id === id);
                if (!source) return null;
                return (
                  <li key={id}>
                    <span className="reading-order">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <strong>{source.title}</strong>
                      <p>
                        {source.sectionIds.length} 节 ·{" "}
                        {source.partial
                          ? "分区选读"
                          : characters(source.retainedCharacters)}
                        {source.resolution === "historical"
                          ? " · 已从历史提交恢复"
                          : ""}
                      </p>
                      {source.note && <small>{source.note}</small>}
                    </div>
                    <Button
                      disabled={!source.available}
                      onClick={() =>
                        navigate((bank ? "bank/" : "library/") + "source-" + id)
                      }
                    >
                      {source.available
                        ? source.sample
                          ? "作者试读"
                          : source.kind === "handbook" || source.partial
                            ? "阅读选文"
                            : "阅读全文"
                        : "全文待恢复"}
                    </Button>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
    </div>
  );
}
export function SourceCoverage({ catalog }) {
  const entries = catalog.coverage || [];
  const [filter, setFilter] = useState("all");
  const sources = new Map(catalog.sources.map((s) => [s.id, s]));
  const readable = (row) => sources.get(row.sourceId)?.available;
  const status = (row) => {
    if (!row.sourceId)
      return row.status === "reference" ? "参考入口" : "非技术内容排除";
    if (readable(row))
      return row.status === "sample"
        ? "作者试读"
        : row.status === "handbook"
          ? "选文可读"
          : "全文可读";
    return sources.get(row.sourceId)?.sectionIds.length
      ? "正文待导入"
      : "原文待恢复";
  };
  return (
    <section className="reading-coverage">
      <h2>逐条核对来源覆盖</h2>
      <p>
        核对各来源的收录范围。手册选文只包含基础知识和面试题，未导入或待恢复的正文单独标记。
      </p>
      <div className="reading-coverage-counts">
        <Button onClick={() => setFilter("all")}>全部 {entries.length}</Button>
        {[
          "全文可读",
          ...(entries.some((row) => row.status === "sample")
            ? ["作者试读"]
            : []),
          ...(entries.some((row) => row.status === "handbook")
            ? ["选文可读"]
            : []),
          "正文待导入",
          "原文待恢复",
          "参考入口",
          "非技术内容排除",
        ].map((value) => (
          <button
            key={value}
            onClick={() => setFilter(value)}
            aria-pressed={filter === value}
          >
            {value}{" "}
            <strong>
              {entries.filter((row) => status(row) === value).length}
            </strong>
          </button>
        ))}
      </div>
      <div>
        {entries
          .filter((row) => filter === "all" || status(row) === filter)
          .map((row, index) => (
            <article key={index}>
              <div>
                <strong>{row.title}</strong>
                <small>
                  {row.repository}
                  {row.line ? ` · README 第 ${row.line} 行` : ""}
                </small>
                <p>{row.reason}</p>
                {row.manual ? (
                  <a href={"#/library/source-" + row.sourceId + "?archive=1"}>
                    阅读补充资料 ↗
                  </a>
                ) : (
                  <a href={row.url} target="_blank" rel="noopener noreferrer">
                    {row.status === "handbook"
                      ? "核对手册 ↗"
                      : "核对仓库入口 ↗"}
                  </a>
                )}
              </div>
              <span
                className={
                  row.sourceId && !readable(row)
                    ? "reading-coverage-missing"
                    : ""
                }
              >
                {status(row)}
              </span>
              {readable(row) && (
                <Button
                  onClick={() =>
                    navigate("library/source-" + row.sourceId + "?archive=1")
                  }
                >
                  {row.status === "sample"
                    ? "阅读试读部分"
                    : row.status === "handbook"
                      ? "阅读选文"
                      : "阅读全文"}
                </Button>
              )}
            </article>
          ))}
      </div>
    </section>
  );
}
