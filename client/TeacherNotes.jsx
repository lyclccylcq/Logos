import { useEffect, useRef, useState } from "react";
import { activeAccountId, api } from "./api.js";
import { useWorkspace } from "./context.jsx";
import { Button, Empty, ErrorNotice, Icon } from "./ui.jsx";
import ReadingMarkdown from "./ReadingMarkdown.jsx";
import { reviewSections, stageSize } from "../shared/teacher.mjs";

// Keep the review independent of the answer stream and the current route.
export function useTeacherReview(notify) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const request = useRef(null);
  const account = activeAccountId();
  useEffect(() => () => request.current?.abort(), []);
  async function run(auto = false) {
    if (request.current || account !== activeAccountId()) return;
    request.current = new AbortController();
    setBusy(true);
    setError("");
    try {
      const result = await api(
        "teacher/summary",
        { auto },
        { signal: request.current.signal },
      );
      if (result.skipped) return;
      setVersion((v) => v + 1);
      notify("阶段总结已保存到 AI 笔记");
      return true;
    } catch (e) {
      if (e.name !== "AbortError") {
        setError(e.message);
        if (auto) notify("问答已保存，可到 AI 笔记重试阶段总结");
      }
    } finally {
      request.current = null;
      setBusy(false);
    }
  }
  return { busy, error, version, run, refresh: () => setVersion((v) => v + 1) };
}

export function TeacherAnswer({ entry, prefix }) {
  return <ReadingMarkdown markdown={entry.answer} prefix={prefix + entry.id} />;
}

function sourcePath({ kind, target }) {
  if (kind === "practice") return "#/practice/" + target;
  if (kind === "section") return "#/library/" + target;
  if (kind === "point") return "#/library/" + target + "?view=cards";
}

const when = (timestamp) =>
  new Date(timestamp).toLocaleString("zh-CN", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

function Question({ entry, linked = false }) {
  const [open, setOpen] = useState(linked);
  const path = sourcePath(entry);
  return (
    <div className={"teacher-record" + (linked ? " linked" : " panel")}>
      <button aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>
          <small>
            {entry.title} · {when(entry.createdAt)}
          </small>
          <strong>{entry.question}</strong>
        </span>
        <Icon name={open ? "down" : "chevron"} size={16} />
      </button>
      {open && (
        <div className="teacher-answer">
          {entry.quote && <blockquote>{entry.quote}</blockquote>}
          <TeacherAnswer entry={entry} prefix="note-" />
          {path && (
            <a href={path}>
              回到学习页 <Icon name="chevron" size={13} />
            </a>
          )}
        </div>
      )}
    </div>
  );
}

function Summary({ item }) {
  const [selected, setSelected] = useState(null);
  return (
    <article className="teacher-summary panel">
      <header>
        <h2>第 {item.id} 次总结</h2>
        <small>
          {when(item.createdAt)} · {item.entries.length} 次提问
        </small>
      </header>
      {Object.entries(reviewSections).map(([key, label]) => (
        <section key={key}>
          <h3>
            <Icon
              name={
                { gaps: "layers", pitfalls: "alert", checks: "target" }[key]
              }
              size={16}
            />
            {label}
          </h3>
          {!item.content[key].length && <p>本次提问中没有足够的依据。</p>}
          {item.content[key].map(({ text, questionId }, i) => {
            const index = item.entries.findIndex(
              (entry) => entry.id === questionId,
            );
            const id = key + i;
            return (
              <div key={i}>
                <p>
                  {text}{" "}
                  <button
                    aria-expanded={selected === id}
                    onClick={() => setSelected(selected === id ? null : id)}
                  >
                    {selected === id ? "收起依据" : "提问 " + (index + 1)}
                  </button>
                </p>
                {selected === id && (
                  <Question entry={item.entries[index]} linked />
                )}
              </div>
            );
          })}
        </section>
      ))}
    </article>
  );
}

export default function TeacherNotes({ review }) {
  const { state, config, action } = useWorkspace();
  const [view, setView] = useState("questions");
  const [search, setSearch] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [positions, setPositions] = useState([]);
  const before = positions.at(-1);
  const [savingAuto, setSavingAuto] = useState(null);
  const auto = savingAuto ?? state.preferences.autoSummary !== false;
  const summaries = view === "summaries";
  const page = result?.view === view ? result : null;
  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ view });
    if (before) query.set("before", before);
    if (!summaries && search) query.set("q", search);
    setResult(null);
    setError("");
    const timer = setTimeout(
      () => {
        api("teacher/notes?" + query, undefined, { signal: controller.signal })
          .then((data) => {
            if (!controller.signal.aborted) setResult({ ...data, view });
          })
          .catch((e) => {
            if (!controller.signal.aborted) setError(e.message);
          });
      },
      query.has("q") ? 200 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [view, before, search, review.version, retry]);

  function show(tab) {
    setView(tab);
    setPositions([]);
  }
  return (
    <div className="page teacher-notes">
      <header className="page-heading">
        <div>
          <h1>AI 笔记</h1>
          <p>回看你问过的问题，找出值得再练一次的知识点。</p>
        </div>
      </header>
      <section className="teacher-batch panel">
        <div>
          <h2>{page ? page.pending + " 个问题待总结" : "阶段总结"}</h2>
          <p>
            每次从最早的待总结问题中选取最多 {stageSize}{" "}
            个，整理知识缺口、易错点和自测题。
          </p>
          <label>
            <input
              type="checkbox"
              checked={auto}
              disabled={savingAuto !== null}
              onChange={(e) => {
                const autoSummary = e.target.checked;
                setSavingAuto(autoSummary);
                action({ type: "preferences", value: { autoSummary } })
                  .catch(() => {})
                  .finally(() => setSavingAuto(null));
              }}
            />
            每满 {stageSize} 个问题自动总结一次
          </label>
          <small>每次总结会额外调用一次你的模型。</small>
        </div>
        {config.configured ? (
          <Button
            icon="spark"
            variant="primary"
            busy={review.busy}
            disabled={!page?.pending}
            onClick={async () => {
              if (await review.run()) show("summaries");
            }}
          >
            {review.busy ? "总结中…" : "立即总结"}
          </Button>
        ) : (
          <a className="button" href="#/ai">
            前往 AI 配置
          </a>
        )}
      </section>
      <ErrorNotice message={review.error} />
      <div className="tabs">
        <button
          className={!summaries ? "active" : ""}
          onClick={() => show("questions")}
        >
          问答记录
        </button>
        <button
          className={summaries ? "active" : ""}
          onClick={() => show("summaries")}
        >
          阶段总结
        </button>
      </div>
      {!summaries && (
        <div className="search-field full-search">
          <Icon name="search" size={16} />
          <input
            type="search"
            aria-label="搜索问答记录"
            maxLength={100}
            placeholder="搜索章节、问题、选文或回答…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPositions([]);
            }}
          />
        </div>
      )}
      {error ? (
        <ErrorNotice message={error} retry={() => setRetry((n) => n + 1)} />
      ) : !page ? (
        <p role="status">正在读取笔记…</p>
      ) : !page.items.length ? (
        <Empty
          icon="notebook"
          title={
            summaries
              ? "还没有阶段总结"
              : search
                ? "没有匹配的问答"
                : "还没有问答记录"
          }
          action={
            !search &&
            !summaries && (
              <a className="button" href="#/library">
                打开八股资料库
              </a>
            )
          }
        >
          {summaries
            ? "有完整问答后，就可以生成总结。"
            : search
              ? "换一个关键词试试。"
              : "在学习页点右下角的「AI 老师」，完整问答会自动保存在这里。"}
        </Empty>
      ) : (
        page.items.map((item) =>
          summaries ? (
            <Summary key={item.id} item={item} />
          ) : (
            <Question key={item.id} entry={item} />
          ),
        )
      )}
      {page && (page.more || before) && (
        <nav aria-label="笔记翻页">
          <Button
            disabled={!before}
            onClick={() => {
              setPositions(positions.slice(0, -1));
              window.scrollTo(0, 0);
            }}
          >
            上一页
          </Button>
          <Button
            disabled={!page.more}
            onClick={() => {
              setPositions([...positions, page.items.at(-1).id]);
              window.scrollTo(0, 0);
            }}
          >
            下一页
          </Button>
        </nav>
      )}
    </div>
  );
}
