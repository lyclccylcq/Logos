import { useState } from "react";
import { useWorkspace } from "../context.jsx";
import { focusReadingTarget, scrollTo } from "./ReaderNavigation.jsx";

export function JavaFile({ program, notify }) {
  const { code, name, expected, setup } = program;
  return (
    <details className="lesson-file">
      <summary>运行完整文件 · {name}.java</summary>
      <p>
        用 JDK
        21。把整个文件单独保存在练习目录中。页面有多段程序时，每段分开运行。
      </p>
      {setup && <p>{setup}</p>}
      <div className="lesson-file-actions">
        <a
          download={name + ".java"}
          href={
            "data:text/plain;charset=utf-8," + encodeURIComponent(code + "\n")
          }
        >
          下载 {name}.java
        </a>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              notify("已复制完整文件");
            } catch {
              notify("无法复制，请下载文件或手动选择代码");
            }
          }}
        >
          复制完整代码
        </button>
      </div>
      <pre>
        <code>{code}</code>
      </pre>
      <p>
        在文件所在目录打开终端，依次运行下面两行。第一行没有报错再运行第二行。
      </p>
      <pre>
        <code>{"javac -encoding UTF-8 " + name + ".java\njava " + name}</code>
      </pre>
      <p>对照输出</p>
      <pre>
        <code>{expected}</code>
      </pre>
      <p>
        找不到文件时，核对目录和扩展名。重复下载若带有“(1)”等后缀，在新目录里改回{" "}
        {name}.java。改了代码却看到旧结果时，先保存文件，再重新编译。
      </p>
    </details>
  );
}

export function FirstPass({ exercise, toc }) {
  const { title, demo, question, answer, first, later } = exercise;
  return (
    <details className="lesson-first-pass">
      <summary>纸笔起步 · {title}</summary>
      <p>{demo}</p>
      <p>
        <strong>换你试试　</strong>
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
      aria-label="换个条件再做"
    >
      <h3>换个条件再做</h3>
      <p>{question}</p>
      <label>
        先写预测和理由
        <textarea
          rows="3"
          maxLength={5000}
          value={draft}
          placeholder="这次变了什么？我预计会怎样？"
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
        <p>先检查结果，再检查理由。只猜中结果或看过提示，选“还需要提示”。</p>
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
