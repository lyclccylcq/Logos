import { useEffect, useState } from "react";
import { useWorkspace, navigate } from "../context.jsx";
import {
  Icon,
  Button,
  Stage,
  Badge,
  Empty,
  ErrorNotice,
  SectionTitle,
} from "../ui.jsx";
import { STAGES, DIFFICULTIES } from "../../shared/learning.mjs";
import { CreationForm, PointEditor } from "./CardForms.jsx";

export default function PointDetail({ id }) {
  const { state, stats, action, notify } = useWorkspace();
  const context = stats.index.context(id);
  const point = context.point;
  const [tab, setTab] = useState("learn");
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [note, setNote] = useState(state.notes[id] || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (point) action({ type: "view", id }).catch(() => {});
  }, [id]);
  if (!point)
    return (
      <div className="page">
        <Empty
          title="找不到这个知识点"
          action={
            <Button onClick={() => navigate("library")}>返回知识库</Button>
          }
        />
      </div>
    );
  const questions = state.questions.filter((item) => item.pointId === id);
  const mastery = stats.points.get(id);
  async function saveNote() {
    setBusy(true);
    setError("");
    try {
      await action({ type: "note", id, value: note });
      notify("笔记已保存");
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="detail-layout">
      <div className="detail-main">
        <button
          className="back-link"
          onClick={() => navigate("library?domain=" + context.domain.id)}
        >
          <Icon name="chevron" size={13} />
          {context.domain.name}
          <span>/</span>
          {context.topic.name}
        </button>
        <div className="detail-heading">
          <div>
            <h1>{point.title}</h1>
            <p>{point.summary}</p>
          </div>
          {point.canEdit !== false && (
            <button
              className="icon-button outlined"
              aria-label="编辑知识点"
              onClick={() => setEditing(true)}
            >
              <Icon name="edit" size={17} />
            </button>
          )}
        </div>
        <div className="detail-meta">
          {point.sharedBy && <span>@{point.sharedBy} 共享</span>}
          <Stage value={mastery.stage} />
          <span>{mastery.history.length} 次回答</span>
          <span className="metadata-divider" />
          <label>
            掌握状态
            <select
              aria-label="调整掌握状态"
              value={state.mastery[id] || "auto"}
              onChange={(event) =>
                action({ type: "mastery", id, value: event.target.value })
                  .then(() => notify("掌握状态已更新"))
                  .catch(() => {})
              }
            >
              <option value="auto">根据表现自动判断</option>
              {Object.entries(STAGES).map(([key, item]) => (
                <option key={key} value={key}>
                  {item.title}（手动）
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="tabs">
          {[
            ["learn", "练习卡片"],
            ["questions", "面试问题", questions.length],
            ["notes", "个人笔记"],
          ].map(([key, title, count]) => (
            <button
              key={key}
              className={tab === key ? "active" : ""}
              onClick={() => setTab(key)}
            >
              {title}
              {count !== undefined && <span>{count}</span>}
            </button>
          ))}
        </div>
        {tab === "learn" && (
          <article className="knowledge-article">
            <section>
              <h2>概念与定义</h2>
              <p>{point.explanation}</p>
            </section>
            {point.principles.length > 0 && (
              <section>
                <h2>理解底层原理</h2>
                <ul className="principle-list">
                  {point.principles.map((text, i) => (
                    <li key={i}>
                      <span className="principle-marker" />
                      <p>{text}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {point.example && (
              <section>
                <h2>把原理放进一个例子</h2>
                <div className="example-callout">
                  <Icon name="terminal" size={19} />
                  <p>{point.example}</p>
                </div>
              </section>
            )}
            {point.code && (
              <section className="code-section">
                <header>
                  <span>{point.language || "code"}</span>
                  <button
                    onClick={() =>
                      navigator.clipboard
                        .writeText(point.code)
                        .then(() => notify("代码已复制"))
                        .catch(() => notify("复制失败，请手动选择代码"))
                    }
                  >
                    复制代码
                  </button>
                </header>
                <pre>
                  <code>{point.code}</code>
                </pre>
              </section>
            )}
            {point.misconceptions.length > 0 && (
              <section>
                <h2>常见误区</h2>
                <div className="misconception">
                  {point.misconceptions.map((text, i) => (
                    <p key={i}>
                      <Icon name="info" size={16} />
                      {text}
                    </p>
                  ))}
                </div>
              </section>
            )}
            {point.sources?.some((source) =>
              /^https:\/\//.test(source.url),
            ) && (
              <section className="knowledge-sources">
                <h2>资料来源</h2>
                <ul>
                  {point.sources
                    .filter((source) => /^https:\/\//.test(source.url))
                    .map((source) => (
                      <li key={source.url}>
                        <a
                          href={source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {source.title}
                        </a>
                        <span>
                          {source.kind === "verification"
                            ? "官方资料 / 论文"
                            : source.repository}
                        </span>
                      </li>
                    ))}
                </ul>
              </section>
            )}
            <section className="recall-invite">
              <div>
                <h3>理解之后，试着讲出来。</h3>
                <p>暂时合上讲解，用自己的语言回答一道面试题。</p>
              </div>
              <Button
                variant="primary"
                icon="practice"
                onClick={() =>
                  questions[0]
                    ? navigate("practice/" + questions[0].id)
                    : setCreating(true)
                }
              >
                {questions.length ? "开始主动回忆" : "添加面试问题"}
              </Button>
            </section>
            {point.relatedIds.some((id) => stats.index.points.has(id)) && (
              <section>
                <h2>连接相关知识</h2>
                <div className="related-links">
                  {point.relatedIds.map((relatedId) => {
                    const related = stats.index.points.get(relatedId);
                    return (
                      related && (
                        <button
                          key={relatedId}
                          onClick={() => navigate("library/" + relatedId)}
                        >
                          <Icon name="network" size={15} />
                          {related.title}
                          <Icon name="chevron" size={13} />
                        </button>
                      )
                    );
                  })}
                </div>
              </section>
            )}
          </article>
        )}
        {tab === "questions" && (
          <div className="question-list">
            <SectionTitle
              title="用问题检验理解"
              action={
                <Button icon="plus" onClick={() => setCreating(true)}>
                  添加问题
                </Button>
              }
            />
            {questions.length ? (
              questions.map((question) => (
                <div className="question-item panel" key={question.id}>
                  <div>
                    <Badge>{DIFFICULTIES[question.difficulty]}</Badge>
                    <button
                      aria-label="收藏题目"
                      aria-pressed={state.bookmarks.some(
                        (item) => item.questionId === question.id,
                      )}
                      className={
                        "icon-button " +
                        (state.bookmarks.some(
                          (item) => item.questionId === question.id,
                        )
                          ? "is-bookmarked"
                          : "")
                      }
                      onClick={() =>
                        action({ type: "bookmark", id: question.id }).catch(
                          () => {},
                        )
                      }
                    >
                      <Icon name="bookmark" size={17} />
                    </button>
                  </div>
                  <h3>{question.text}</h3>
                  <details>
                    <summary>查看参考答案</summary>
                    <p>{question.reference}</p>
                  </details>
                  <footer>
                    {question.sharedBy && (
                      <span>@{question.sharedBy} 共享</span>
                    )}
                    {question.canEdit !== false && (
                      <button
                        className="text-button"
                        onClick={() => setEditingQuestion(question)}
                      >
                        <Icon name="edit" size={14} />
                        编辑问题
                      </button>
                    )}
                    <Button
                      variant="primary"
                      onClick={() => navigate("practice/" + question.id)}
                    >
                      开始回答
                    </Button>
                  </footer>
                </div>
              ))
            ) : (
              <Empty title="这个知识点还没有面试题" />
            )}
          </div>
        )}
        {tab === "notes" && (
          <div className="notes-editor">
            <h2>留下自己的理解</h2>
            <p>写下关键推导、易错的条件，或者一个让你真正理解的例子。</p>
            <textarea
              aria-label="个人笔记"
              placeholder="从「我原来以为…」开始，也很好。"
              value={note}
              rows={16}
              maxLength={30000}
              onChange={(event) => setNote(event.target.value)}
            />
            <ErrorNotice message={error} />
            <div>
              <span>{note.length} / 30000</span>
              <Button
                variant="primary"
                busy={busy}
                disabled={note === (state.notes[id] || "")}
                onClick={saveNote}
              >
                保存笔记
              </Button>
            </div>
          </div>
        )}
      </div>
      {editing && (
        <PointEditor point={point} onClose={() => setEditing(false)} />
      )}
      {creating && (
        <CreationForm
          initialKind="question"
          pointId={id}
          onClose={() => setCreating(false)}
        />
      )}
      {editingQuestion && (
        <CreationForm
          initialKind="question"
          pointId={id}
          question={editingQuestion}
          onClose={() => setEditingQuestion(null)}
        />
      )}
    </div>
  );
}
