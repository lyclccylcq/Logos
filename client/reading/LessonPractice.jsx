import { useState } from "react";
import { useWorkspace } from "../context.jsx";
import { focusReadingTarget, scrollTo } from "./ReaderNavigation.jsx";

export function FirstPass({ exercise, toc }) {
  const { title, demo, question, answer, first, later } = exercise;
  return (
    <details className="lesson-first-pass">
      <summary>概念导读 · {title}</summary>
      <p>{demo}</p>
      <p>
        <strong>想一想　</strong>
        {question}
      </p>
      <details>
        <summary>核对这一步</summary>
        <p>{answer}</p>
      </details>
      <div className="lesson-file-actions">
        {[first, later].map((heading, i) => {
          const target = toc.find((entry) => entry.text === heading);
          return target ? (
            <button
              type="button"
              key={heading}
              aria-controls={target.id}
              onClick={() =>
                focusReadingTarget(target.id, { watchLayout: false })
              }
            >
              {i ? "第二遍再看" : "先读"} · {heading}
            </button>
          ) : null;
        })}
      </div>
    </details>
  );
}

export function LessonSegments({ stops, toc }) {
  const targets = stops.map(([heading]) => toc.find((h) => h.text === heading));
  if (targets.some((h) => !h)) return null;
  return (
    <nav className="lesson-segments" aria-label="分段学习">
      <p>分 {stops.length} 段读 · 每段末尾有一道自检题</p>
      <div>
        {stops.map(([heading, goal], index) => (
          <button
            type="button"
            key={heading}
            aria-controls={targets[index].id}
            onClick={() =>
              focusReadingTarget(targets[index].id, { watchLayout: false })
            }
          >
            {index + 1}. {goal}
          </button>
        ))}
      </div>
    </nav>
  );
}

export function TransferTask({ id, task, toc, preview, revisit }) {
  const [question, answer, pitfall, heading] = task;
  const { practiceDrafts } = useWorkspace();
  const drafts = !preview ? practiceDrafts : null;
  const [draft, setDraft] = useState(() => drafts?.get(id) || "");
  const [writing] = useState(() => Boolean(draft));
  const [outcome, setOutcome] = useState("");
  const target = toc.find((item) => item.text === heading);
  function edit(text) {
    setDraft(text);
    setOutcome("");
    if (text) drafts?.set(id, text);
    else drafts?.delete(id);
  }
  return (
    <section
      className="lesson-transfer"
      id={id + "-exercise"}
      aria-label="模拟追问"
    >
      <small>Logos 原创 · 试着解释条件和理由</small>
      <p>{question}</p>
      <details open={writing}>
        <summary>写下思路（选填）</summary>
        <label>
          试着口述，也可以写下思路
          <textarea
            rows="3"
            maxLength={5000}
            value={draft}
            placeholder="先说结论，再解释原因和适用条件。"
            onChange={(e) => edit(e.target.value)}
          />
        </label>
        <div className="bridge-head">
          <small>
            {preview
              ? "预览内容不保存。"
              : "本次打开期间可回来接着写，刷新或退出即清空。要长期保存请写进笔记。"}
          </small>
          {draft && (
            <button type="button" onClick={() => edit("")}>
              清空预测
            </button>
          )}
        </div>
      </details>
      <details>
        <summary>核对结果和理由</summary>
        {draft.trim() && (
          <p className="lesson-prediction">
            <strong>我的预测　</strong>
            {draft}
          </p>
        )}
        <p>{answer}</p>
        <p>
          <strong>容易出错的地方　</strong>
          {pitfall}
        </p>
        {revisit ? (
          <button type="button" onClick={revisit}>
            回课文核对「{heading}」↗
          </button>
        ) : (
          target && (
            <button type="button" onClick={() => scrollTo(target.id)}>
              回看「{heading}」↑
            </button>
          )
        )}
        <p>想想自己能否解释原因和适用条件。</p>
        <div className="lesson-file-actions" role="group" aria-label="本次自评">
          {["能独立解释", "还需要提示"].map((s) => (
            <button
              type="button"
              key={s}
              aria-pressed={outcome === s}
              onClick={() => setOutcome(s)}
            >
              {s}
            </button>
          ))}
        </div>
        {outcome && (
          <p role="status">
            {outcome === "能独立解释"
              ? "明天合上答案再做一次，试着讲清原因。"
              : "回看上面的步骤，找出第一次和预测不一致的地方，再重新作答。"}
            本次自评不会改变已读或掌握状态。
          </p>
        )}
      </details>
    </section>
  );
}
