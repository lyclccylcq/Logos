import { memo, useEffect, useRef } from "react";
import { useWorkspace } from "../context.jsx";
import { Button, ErrorNotice, Icon } from "../ui.jsx";
import { TeacherAnswer } from "./TeacherAnswer.jsx";
import { questionLimit, quoteLimit, stageSize } from "../../shared/teacher.mjs";
import Panel from "./Panel.jsx";
import { useLesson } from "./useLesson.js";
import { useConversation } from "./useConversation.js";

const depths = {
  simple: "概念入门",
  standard: "原理与机制",
  deep: "实现与边界",
};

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
  const { kind, title } = lesson || {};
  const visible = available && open;
  const {
    draft,
    edit,
    entries,
    pending,
    active,
    send: ask,
    historyError,
    reload,
    stop,
  } = useConversation(lesson, visible, review);
  const depth = state.preferences.depth;
  const log = useRef(null);
  const input = useRef(null);
  const follow = useRef(true);
  const launcher = useRef(null);
  function send(value, level) {
    follow.current = true;
    return ask(value, level);
  }
  useEffect(() => {
    follow.current = true;
  }, [visible, kind, lesson?.target]);
  useEffect(() => {
    if (log.current && follow.current)
      log.current.scrollTop = log.current.scrollHeight;
  }, [visible, entries, pending, draft.error, draft.material]);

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
        {historyError ? (
          <ErrorNotice message={historyError} retry={reload} />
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
              <Button key="stop" type="button" icon="stop" onClick={stop}>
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
