import { memo, useEffect, useRef, useState } from "react";
import { api, stream } from "./api.js";
import { useWorkspace } from "./context.jsx";
import { Button, ErrorNotice, Icon } from "./ui.jsx";
import { TeacherAnswer } from "./TeacherNotes.jsx";
import { questionLimit, quoteLimit, stageSize } from "../shared/teacher.mjs";

const general = { kind: "general", target: "", title: "自由提问" };
const depths = {
  simple: "概念入门",
  standard: "原理与机制",
  deep: "实现与边界",
};

function useLesson(route, reading, stats) {
  const { page, id } = route;
  const sections =
    page === "library" && id && reading?.id === id ? reading.sections : null;
  const [current, setCurrent] = useState(null);
  const [selection, setSelection] = useState("");
  useEffect(() => {
    setSelection("");
    if (!id || !["library", "practice"].includes(page)) return;
    const parts =
      sections?.map((part) => ({
        part,
        node: document.getElementById("section-" + part.id),
      })) || [];
    function follow() {
      if (parts.length < 2 || !window.getSelection()?.isCollapsed) return;
      const visible = parts.find(
        ({ node }) =>
          node?.getBoundingClientRect().bottom > window.innerHeight * 0.3,
      );
      setCurrent((visible || parts.at(-1)).part);
    }
    function select() {
      const range = window.getSelection();
      const start = range?.anchorNode?.parentElement;
      const container = start?.closest(
        ".reading-original-section, .knowledge-article, .question-prompt, .feedback",
      );
      const text =
        container && container.contains(range.focusNode)
          ? range.toString().trim()
          : "";
      if (text) {
        const selected = parts.find(({ node }) => node === container);
        if (selected) setCurrent(selected.part);
      }
      setSelection(text.slice(0, quoteLimit + 1));
    }
    follow();
    document.addEventListener("selectionchange", select);
    if (parts.length > 1)
      window.addEventListener("scroll", follow, { passive: true });
    return () => {
      document.removeEventListener("selectionchange", select);
      window.removeEventListener("scroll", follow);
    };
  }, [page, id, sections]);
  if (page === "library" && id) {
    const point = stats.index.points.get(id);
    if (point)
      return [{ kind: "point", target: id, title: point.title }, selection];
    const part = sections?.includes(current) ? current : sections?.[0];
    return [
      part && { kind: "section", target: part.id, title: part.title },
      selection,
    ];
  }
  if (page === "practice" && id) {
    const question = stats.index.questions.get(id);
    return [
      question && { kind: "practice", target: id, title: question.text },
      selection,
    ];
  }
  return [general, ""];
}

const Exchange = memo(function Exchange({ entry }) {
  return (
    <article className="teacher-turn">
      <div className="teacher-question">
        {entry.quote && <blockquote>{entry.quote}</blockquote>}
        {entry.question}
      </div>
      <TeacherAnswer prefix="teacher-" entry={entry} />
    </article>
  );
});

function Panel({ children, onClose, docked }) {
  const panel = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const el = panel.current;
    const compact = window.matchMedia("(max-width: 700px)");
    function display() {
      if (el.open) el.close();
      if (compact.matches) el.showModal();
      else {
        el.show();
        el.querySelector("textarea")?.focus({ preventScroll: true });
      }
    }
    display();
    function escape(e) {
      if (
        e.key === "Escape" &&
        !e.isComposing &&
        !compact.matches &&
        (el.contains(e.target) || e.target === document.body) &&
        !document.querySelector('[role="dialog"]')
      )
        close.current();
    }
    document.addEventListener("keydown", escape);
    compact.addEventListener("change", display);
    return () => {
      document.removeEventListener("keydown", escape);
      compact.removeEventListener("change", display);
      el.close();
    };
  }, []);
  return (
    <dialog
      ref={panel}
      aria-label="AI 老师"
      className={"teacher-panel" + (docked ? " docked" : "")}
      onCancel={onClose}
      onClick={(e) => {
        if (
          e.target === e.currentTarget &&
          e.clientY < e.currentTarget.getBoundingClientRect().top
        )
          onClose();
      }}
    >
      <header>
        <span className="teacher-symbol">
          <Icon name="spark" size={19} />
        </span>
        <h2>AI 老师</h2>
        <a href="#/teacher">
          <Icon name="notebook" size={15} /> AI 笔记
        </a>
        <button
          className="icon-button"
          aria-label="收起 AI 老师"
          title="收起 AI 老师"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </header>
      {children}
    </dialog>
  );
}

export default function Teacher({
  route,
  reading,
  available,
  open,
  setOpen,
  docked,
  review,
}) {
  const { state, stats, config, action, notify } = useWorkspace();
  const [lesson, selection] = useLesson(route, reading, stats);
  const { kind, target, title } = lesson || {};
  const key = kind + ":" + target;
  const [drafts, setDrafts] = useState({});
  const draft = drafts[key] || {};
  const [history, setHistory] = useState(null);
  const [retry, setRetry] = useState(0);
  const [pending, setPending] = useState(null);
  const controller = useRef(null);
  const latest = useRef(null);
  const log = useRef(null);
  const input = useRef(null);
  const follow = useRef(true);
  const launcher = useRef(null);
  const active = pending?.key === key;
  const entries = history?.key === key ? history.entries : null;
  const depth = state.preferences.depth;
  const visible = available && open;
  function edit(value) {
    setDrafts((old) => ({ ...old, [key]: { ...old[key], ...value } }));
  }
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!visible || !kind) return;
    follow.current = true;
    const request = new AbortController();
    api("teacher/thread?" + new URLSearchParams({ kind, target }), undefined, {
      signal: request.signal,
    })
      .then((entries) => {
        // A slow history read can finish after a new answer was saved.
        const last = latest.current;
        if (last?.key === key && last.entry.id > (entries.at(-1)?.id ?? 0))
          entries = [...entries, last.entry].slice(-8);
        if (!request.signal.aborted) setHistory({ key, entries });
      })
      .catch((e) => {
        if (!request.signal.aborted) setHistory({ key, error: e.message });
      });
    return () => request.abort();
  }, [visible, kind, target, retry]);
  useEffect(() => {
    if (log.current && follow.current)
      log.current.scrollTop = log.current.scrollHeight;
  }, [visible, entries, pending, draft.error, draft.material]);

  async function send(value, level = depth) {
    const question = value.trim();
    if (!question || controller.current || !lesson) return;
    const quote = draft.quote || "";
    const turn = { key, question, quote, answer: "" };
    const request = new AbortController();
    controller.current = request;
    follow.current = true;
    setPending({ ...turn });
    edit({ text: question, error: "" });
    try {
      const offline = !config.configured;
      await stream(
        offline ? "tutor" : "teacher/ask",
        offline
          ? {
              pointId: target,
              depth: level,
              messages: [{ role: "user", content: question }],
            }
          : { kind, target, question, quote, depth: level },
        (event, data) => {
          if (request.signal.aborted) return;
          if (event === "delta") {
            turn.answer += data.text;
            setPending({ ...turn });
          }
          if (event === "result") {
            if (offline) {
              edit({
                text: "",
                material: { question, answer: data.text, id: level },
              });
              return;
            }
            const { entry } = data;
            latest.current = { key, entry };
            setHistory((old) =>
              old?.key === key
                ? {
                    key,
                    entries: [
                      ...(old.entries || []).filter(
                        (item) => item.id !== entry.id,
                      ),
                      entry,
                    ].slice(-8),
                  }
                : old,
            );
            edit({ text: "", quote: "" });
            review.refresh();
            if (
              data.pending >= stageSize &&
              state.preferences.autoSummary !== false
            )
              review.run(true);
          }
        },
        request.signal,
      );
    } catch (e) {
      edit({
        error: request.signal.aborted ? "已停止生成，问题已保留。" : e.message,
      });
    } finally {
      setPending(null);
      controller.current = null;
    }
  }
  function attach() {
    if (!selection) return;
    edit({ quote: selection.slice(0, quoteLimit) });
    if (selection.length > quoteLimit)
      notify("选文最多引用前 " + quoteLimit + " 个字符");
    window.getSelection()?.removeAllRanges();
    input.current?.focus({ preventScroll: true });
  }
  if (!available) return null;
  if (!open)
    return (
      <button
        className="teacher-launch"
        ref={launcher}
        aria-label="打开 AI 老师"
        aria-haspopup="dialog"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          if (config.configured && !active) attach();
          setOpen(true);
        }}
      >
        {pending ? (
          <span className="spinner small" />
        ) : (
          <Icon name="spark" size={19} />
        )}
        {selection && config.configured ? "引用提问" : "AI 老师"}
      </button>
    );
  const offlineCard = !config.configured && kind === "point";
  return (
    <Panel
      docked={docked}
      onClose={() => {
        setOpen(false);
        requestAnimationFrame(() =>
          launcher.current?.focus({ preventScroll: true }),
        );
      }}
    >
      <div className="teacher-context">
        <Icon name={kind === "general" ? "interview" : "book"} size={15} />
        <span title={title}>{title || "等待读取学习内容…"}</span>
      </div>
      <div
        ref={log}
        className="teacher-log"
        onScroll={({ currentTarget: el }) => {
          follow.current =
            el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        }}
      >
        {history?.key === key && history.error ? (
          <ErrorNotice
            message={history.error}
            retry={() => setRetry((n) => n + 1)}
          />
        ) : !entries ? (
          <p role="status">正在读取问答…</p>
        ) : (
          !entries.length &&
          !active &&
          config.configured && (
            <div className="teacher-start">
              <h3>哪里还没想明白？</h3>
              <p>
                {kind === "general"
                  ? "直接输入概念，或打开课程结合原文提问。"
                  : draft.quote
                    ? "已引用选文。输入你的疑问，或选一种讲法。"
                    : "直接问，或选中正文里的词句再点「引用选文」。"}
              </p>
              {kind !== "general" &&
                [
                  ["用白话解释一下", "simple"],
                  ["用一个具体例子推演", "standard"],
                  ["哪些条件最容易被忽略？", "deep"],
                ].map(([prompt, level]) => (
                  <button
                    key={level}
                    disabled={!!pending}
                    onClick={() => send(prompt, level)}
                  >
                    {prompt}
                    <Icon name="chevron" size={14} />
                  </button>
                ))}
            </div>
          )
        )}
        {entries?.map((entry) => (
          <Exchange entry={entry} key={entry.id} />
        ))}
        {offlineCard && draft.material && !active && (
          <Exchange entry={draft.material} />
        )}
        {active && (
          <div className="teacher-turn">
            <div className="teacher-question">
              {pending.quote && <blockquote>{pending.quote}</blockquote>}
              {pending.question}
            </div>
            <div className="teacher-stream" aria-live="off">
              {pending.answer || <span role="status">正在思考…</span>}
            </div>
          </div>
        )}
        {pending && !active && (
          <p role="status">正在回答上一页的问题，完成后会存入 AI 笔记。</p>
        )}
        <ErrorNotice message={draft.error} />
        {!config.configured && (
          <div className="teacher-start">
            <h3>尚未连接模型</h3>
            <p>完成 AI 配置后即可提问、追问和生成阶段总结。</p>
            <a className="button" href="#/ai">
              前往 AI 配置
            </a>
            {offlineCard && (
              <>
                <p>也可以直接阅读已有资料，不调用模型。</p>
                {Object.entries(depths).map(([level, label]) => (
                  <button
                    key={level}
                    disabled={!!pending}
                    onClick={() => send(label, level)}
                  >
                    {label}
                    <Icon name="chevron" size={14} />
                  </button>
                ))}
              </>
            )}
          </div>
        )}
      </div>
      {config.configured && (
        <form
          className="teacher-compose"
          onSubmit={(e) => {
            e.preventDefault();
            send(draft.text || "");
          }}
        >
          {selection && !active && (
            <button
              type="button"
              className="teacher-attach"
              onMouseDown={(e) => e.preventDefault()}
              onClick={attach}
            >
              引用选文
            </button>
          )}
          {draft.quote && !active && (
            <div className="teacher-quote">
              <span title={draft.quote}>{draft.quote}</span>
              <button
                type="button"
                aria-label="取消引用"
                onClick={() => edit({ quote: "" })}
              >
                <Icon name="close" size={15} />
              </button>
            </div>
          )}
          <textarea
            ref={input}
            aria-label="向 AI 老师提问"
            placeholder={
              draft.quote
                ? "这段话哪里不清楚？"
                : "输入问题，Shift + Enter 换行"
            }
            rows={3}
            maxLength={questionLimit}
            readOnly={active}
            disabled={!lesson}
            value={active ? "" : draft.text || ""}
            onChange={(e) => edit({ text: e.target.value })}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                send(draft.text || "");
              }
            }}
          />
          <div className="teacher-tools">
            <select
              aria-label="讲解深度"
              value={depth}
              disabled={!!pending}
              onChange={(e) =>
                action({
                  type: "preferences",
                  value: { depth: e.target.value },
                }).catch(() => {})
              }
            >
              {Object.entries(depths).map(([level, label]) => (
                <option key={level} value={level}>
                  {label}
                </option>
              ))}
            </select>
            {pending ? (
              <Button
                key="stop"
                type="button"
                icon="stop"
                onClick={() => controller.current?.abort()}
              >
                停止
              </Button>
            ) : (
              <Button
                key="send"
                type="submit"
                variant="primary"
                icon="send"
                disabled={!lesson || !draft.text?.trim()}
              >
                发送
              </Button>
            )}
          </div>
        </form>
      )}
      {config.configured && (
        <p className="teacher-foot">
          完整问答存入 AI 笔记 ·{" "}
          {state.preferences.autoSummary !== false ? (
            <a
              href="#/teacher"
              title="可在 AI 笔记里关闭，每次总结会额外调用模型"
            >
              每 {stageSize} 问自动总结
            </a>
          ) : (
            "请核对关键结论"
          )}
        </p>
      )}
    </Panel>
  );
}
