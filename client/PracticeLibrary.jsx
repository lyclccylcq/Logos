import { useEffect, useRef, useState } from "react";
import { useWorkspace, navigate } from "./context.jsx";
import { stream, api } from "./api.js";
import ReadingMarkdown from "./ReadingMarkdown.jsx";
import {
  Icon,
  Button,
  Stage,
  Badge,
  Empty,
  Field,
  Modal,
  ErrorNotice,
  SectionTitle,
} from "./ui.jsx";
import { STAGES, DIFFICULTIES, searchWorkspace } from "../shared/learning.mjs";

export function CreationForm({
  initialKind = "point",
  pointId,
  question,
  onClose,
}) {
  const { state, action, notify, config } = useWorkspace();
  const [kind, setKind] = useState(initialKind);
  const [domainId, setDomainId] = useState(state.domains[0]?.id || "");
  const [topicId, setTopicId] = useState(state.topics[0]?.id || "");
  const [values, setValues] = useState({
    title: "",
    summary: "",
    name: "",
    text: question?.text || "",
    reference: question?.reference || "",
    difficulty: question?.difficulty || "intermediate",
    pointId: pointId || state.points[0]?.id || "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const change = (key) => (event) =>
    setValues((previous) => ({ ...previous, [key]: event.target.value }));
  const availableTopics = state.topics.filter(
    (item) => item.domainId === domainId,
  );
  useEffect(() => {
    if (!availableTopics.some((item) => item.id === topicId))
      setTopicId(availableTopics[0]?.id || "");
  }, [domainId, state.topics]);
  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await action({
        type:
          kind === "question"
            ? question
              ? "question-edit"
              : "question-add"
            : kind + "-add",
        ...values,
        domainId,
        topicId,
        question: kind === "point" ? values.text : undefined,
        id: question?.id,
        version: question?.updatedAt || 0,
      });
      notify(question ? "题目已更新" : "内容已添加到知识库");
      onClose();
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={question ? "编辑面试问题" : "添加知识内容"}
      onClose={onClose}
      wide
    >
      <form className="modal-body form-stack" onSubmit={submit}>
        {config.multiUser && (
          <p>
            {question && !question.sharedBy
              ? "旧卡片的修改只对你可见。"
              : "发布后，所有受邀成员都能学习这些内容。个人笔记和回答仅自己可见。"}
          </p>
        )}
        {!question && (
          <div className="segmented">
            {[
              ["point", "知识点"],
              ["question", "面试题"],
              ["topic", "主题"],
              ["domain", "领域"],
            ].map(([id, text]) => (
              <button
                type="button"
                className={kind === id ? "active" : ""}
                key={id}
                onClick={() => setKind(id)}
              >
                {text}
              </button>
            ))}
          </div>
        )}
        {["topic", "point"].includes(kind) && (
          <Field label="所属领域">
            <select
              value={domainId}
              onChange={(event) => setDomainId(event.target.value)}
            >
              {state.domains.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        {kind === "point" && (
          <>
            <Field label="所属主题">
              <select
                required
                value={topicId}
                onChange={(event) => setTopicId(event.target.value)}
              >
                <option value="" disabled>
                  请选择主题
                </option>
                {availableTopics.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="知识点标题">
              <input
                autoComplete="off"
                required
                maxLength={150}
                value={values.title}
                onChange={change("title")}
                placeholder="例如：ConcurrentHashMap 的并发控制"
              />
            </Field>
            <Field label="简明定义">
              <textarea
                required
                rows={3}
                maxLength={2000}
                value={values.summary}
                onChange={change("summary")}
                placeholder="用几句话说明这个概念。"
              />
            </Field>
          </>
        )}
        {kind === "question" && (
          <Field label="所属知识点">
            <select
              required
              value={values.pointId}
              onChange={change("pointId")}
            >
              {state.points.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </Field>
        )}
        {["domain", "topic"].includes(kind) && (
          <Field label={kind === "domain" ? "领域名称" : "主题名称"}>
            <input
              required
              maxLength={100}
              value={values.name}
              onChange={change("name")}
              placeholder="输入名称"
            />
          </Field>
        )}
        {["question", "point"].includes(kind) && (
          <>
            <Field label={"面试问题" + (kind === "point" ? "（可选）" : "")}>
              <textarea
                required={kind === "question"}
                rows={2}
                maxLength={3000}
                value={values.text}
                onChange={change("text")}
                placeholder="从一个能验证理解的问题开始。"
              />
            </Field>
            {(kind === "question" || values.text.trim()) && (
              <Field label="参考答案">
                <textarea
                  required
                  rows={4}
                  maxLength={15000}
                  value={values.reference}
                  onChange={change("reference")}
                  placeholder="可编辑的参考解释，说明关键机制和适用条件。"
                />
              </Field>
            )}
          </>
        )}
        {kind === "question" && (
          <Field label="难度">
            <select value={values.difficulty} onChange={change("difficulty")}>
              {Object.entries(DIFFICULTIES).map(([key, title]) => (
                <option key={key} value={key}>
                  {title}
                </option>
              ))}
            </select>
          </Field>
        )}
        <ErrorNotice message={error} />
        <div className="modal-actions">
          <Button type="button" onClick={onClose}>
            取消
          </Button>
          <Button variant="primary" busy={busy} type="submit">
            保存内容
          </Button>
        </div>
      </form>
    </Modal>
  );
}
export function PointEditor({ point, onClose }) {
  const { state, action, notify } = useWorkspace();
  const [value, setValue] = useState({
    ...point,
    principles: point.principles.join("\n"),
    misconceptions: point.misconceptions.join("\n"),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await action({
        type: "point-edit",
        id: point.id,
        version: point.updatedAt || 0,
        value: {
          ...value,
          principles: value.principles
            .split("\n")
            .filter((item) => item.trim()),
          misconceptions: value.misconceptions
            .split("\n")
            .filter((item) => item.trim()),
        },
      });
      notify("知识内容已保存");
      onClose();
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title="编辑知识点" onClose={onClose} wide>
      <form className="modal-body form-stack" onSubmit={submit}>
        {point.sharedBy && <p>修改将同步给所有小组成员。</p>}
        <Field label="所属主题">
          <select
            value={value.topicId}
            onChange={(event) =>
              setValue({ ...value, topicId: event.target.value })
            }
          >
            {state.domains.map((domain) => (
              <optgroup key={domain.id} label={domain.name}>
                {state.topics
                  .filter((topic) => topic.domainId === domain.id)
                  .map((topic) => (
                    <option key={topic.id} value={topic.id}>
                      {topic.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </Field>
        {[
          ["title", "标题", 1],
          ["summary", "简明定义", 2],
          ["explanation", "详细解释", 5],
          ["principles", "底层原理（每行一条）", 5],
          ["example", "实际示例", 3],
          ["code", "代码示例", 6],
          ["misconceptions", "常见误区（每行一条）", 3],
        ].map(([key, label, rows]) => (
          <Field key={key} label={label}>
            {rows === 1 ? (
              <input
                required
                value={value[key]}
                maxLength={150}
                onChange={(event) =>
                  setValue({ ...value, [key]: event.target.value })
                }
              />
            ) : (
              <textarea
                required={["summary", "explanation"].includes(key)}
                value={value[key]}
                maxLength={20000}
                rows={rows}
                className={key === "code" ? "code-input" : ""}
                onChange={(event) =>
                  setValue({ ...value, [key]: event.target.value })
                }
              />
            )}
          </Field>
        ))}
        <Field label="代码语言">
          <select
            value={value.language || "text"}
            onChange={(event) =>
              setValue({ ...value, language: event.target.value })
            }
          >
            {["java", "kotlin", "sql", "python", "javascript", "text"].map(
              (language) => (
                <option value={language} key={language}>
                  {language}
                </option>
              ),
            )}
          </select>
        </Field>
        <ErrorNotice message={error} />
        <div className="modal-actions">
          <Button type="button" onClick={onClose}>
            取消
          </Button>
          <Button variant="primary" type="submit" busy={busy}>
            保存修改
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function Coach({ point }) {
  const { state, config, action } = useWorkspace();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef();
  const bottom = useRef();
  const [catalog, setCatalog] = useState(null);
  useEffect(() => {
    let active = true;
    api("library")
      .then((value) => {
        if (active) setCatalog(value);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);
  async function send(value, depth = state.preferences.depth) {
    const content = value.trim();
    if (!content || busy) return;
    const next = [...messages, { role: "user", content }].slice(-18);
    setMessages([...next, { role: "assistant", content: "", depth }]);
    setInput("");
    setBusy(true);
    setError("");
    controller.current = new AbortController();
    let output = "";
    try {
      await stream(
        "tutor",
        {
          pointId: point.id,
          depth,
          messages: config.configured
            ? next.map((item) => ({
                role: item.role,
                content: item.content.slice(0, 10000),
              }))
            : next.filter((item) => item.role === "user"),
        },
        (event, data) => {
          if (event === "delta") {
            output += data.text;
            setMessages([
              ...next,
              { role: "assistant", content: output, depth },
            ]);
          }
        },
        controller.current.signal,
      );
    } catch (error) {
      if (error.name !== "AbortError") {
        setError(error.message);
        setMessages(next);
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <aside className="coach-panel">
      <div className="coach-heading">
        <span className="coach-mark">
          <Icon name="cpu" size={18} />
        </span>
        <div>
          <h3>学习助手</h3>
          <span>
            {config.configured ? config.model : "资料讲解 · 未接入模型"}
          </span>
        </div>
      </div>
      <Field
        label="本次讲解层次"
        hint="切换后生成新的讲解；原文章节始终完整保留。"
      >
        <select
          value={state.preferences.depth}
          disabled={busy}
          onChange={async (event) => {
            const depth = event.target.value;
            try {
              await action({
                type: "preferences",
                value: { depth },
              });
              await send("请按所选层次完整讲解当前知识点", depth);
            } catch (error) {
              setError(error.message);
            }
          }}
        >
          <option value="simple">概念入门：定义与推演</option>
          <option value="standard">原理与机制：完整原文</option>
          <option value="deep">实现与边界：代码与限制</option>
        </select>
      </Field>
      <div className="coach-context">
        <Icon name="book" size={14} />
        <span>正在学习 {point.title}</span>
      </div>
      <div className="coach-messages">
        {!messages.length && (
          <div className="coach-intro">
            <h4>
              {config.configured
                ? "把没想通的地方，问清楚。"
                : "按层次阅读，先理解再练习。"}
            </h4>
            <p>
              {config.configured
                ? "结合当前知识点、掌握程度和历史回答，继续探索。"
                : "入门讲概念，机制读原文，深入看代码。资料不足会明确显示缺口。"}
            </p>
            {[
              ["用更直观的方式解释", "simple"],
              ["给一个实际应用的例子", "standard"],
              ["这个知识点有哪些边界条件？", "deep"],
            ].map(([text, depth]) => (
              <button
                key={text}
                className="prompt-button"
                onClick={() => send(text, depth)}
              >
                {text}
                <Icon name="chevron" size={13} />
              </button>
            ))}
          </div>
        )}
        {messages.map((item, i) => (
          <div key={i} className={"coach-message " + item.role}>
            <small>
              {item.role === "user"
                ? "你"
                : "学习助手 · " +
                  {
                    simple: "概念入门",
                    standard: "原理与机制",
                    deep: "实现与边界",
                  }[item.depth || "standard"]}
            </small>
            {item.role === "assistant" && item.content ? (
              <ReadingMarkdown
                markdown={item.content}
                source={{ repository: "Logos", url: window.location.href }}
                catalog={catalog}
                prefix={"coach-" + i}
              />
            ) : (
              <p>
                {item.content || (
                  <span className="typing-dots">正在读取资料…</span>
                )}
              </p>
            )}
          </div>
        ))}
        <div ref={bottom} />
      </div>
      <ErrorNotice message={error} />
      <form
        className="coach-input"
        onSubmit={(event) => {
          event.preventDefault();
          send(input);
        }}
      >
        <textarea
          aria-label="向学习助手提问"
          placeholder="针对当前知识点提问…"
          rows={2}
          value={input}
          maxLength={4000}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              send(input);
            }
          }}
        />
        <button
          className="icon-button"
          aria-label="发送问题"
          disabled={!input.trim() || busy}
          type="submit"
        >
          {busy ? (
            <span className="spinner small" />
          ) : (
            <Icon name="send" size={16} />
          )}
        </button>
      </form>
      <p className="coach-footnote">
        {config.configured
          ? "AI 解释可作为线索，请结合资料核实。"
          : "各层读取不同资料；缺少独立内容时明确显示缺口。"}
        <button onClick={() => navigate("ai")}>AI 配置</button>
      </p>
    </aside>
  );
}

function PointDetail({ id }) {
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
      <Coach key={id} point={point} />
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
export function LegacySharing() {
  const { state, action, notify } = useWorkspace();
  const [selected, setSelected] = useState(null),
    [busy, setBusy] = useState(false);
  const labels = {
    domains: "领域",
    topics: "主题",
    points: "知识点",
    questions: "面试题",
  };
  if (!state.privateCards?.length) return null;
  async function publish() {
    setBusy(true);
    try {
      await action({
        type: "card-publish",
        id: selected.id,
        version: selected.version,
      });
      setSelected(null);
      notify("已发布到小组，个人记录保持私有");
    } catch {
      setSelected(null);
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="panel legacy-sharing">
      <summary>旧版个人补充 · {state.privateCards.length} 项尚未共享</summary>
      <p>
        可依次发布领域、主题、知识点和面试题。每项由你确认后才会进入小组资料库。
      </p>
      {state.privateCards.map((card) => (
        <div key={card.id} className="account-list-row">
          <span>
            {labels[card.kind]} · {card.title}
          </span>
          <Button
            onClick={() => setSelected({ ...card, version: state.revision })}
          >
            共享
          </Button>
        </div>
      ))}
      {selected && (
        <Modal title="共享给受邀小组？" onClose={() => setSelected(null)}>
          <div className="modal-body form-stack">
            <strong>{selected.title}</strong>
            <p>
              成员将看到这一项的完整知识内容。笔记、回答和进度仍仅自己可见。
            </p>
            <div className="study-actions">
              <Button variant="primary" busy={busy} onClick={publish}>
                确认共享
              </Button>
              <Button disabled={busy} onClick={() => setSelected(null)}>
                取消
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </details>
  );
}
export default function Library({ pointId, query }) {
  const { state, stats } = useWorkspace();
  const [domainId, setDomainId] = useState(query.get("domain") || "all");
  const [topicId, setTopicId] = useState("all");
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState("all");
  const [creating, setCreating] = useState(false);
  useEffect(() => {
    setDomainId(query.get("domain") || "all");
    setTopicId("all");
  }, [query.toString()]);
  if (pointId) return <PointDetail key={pointId} id={pointId} />;
  const matches = new Set(
    searchWorkspace(state, search).points.map((item) => item.id),
  );
  const filtered = state.points.filter((point) => {
    const context = stats.index.context(point.id);
    return (
      matches.has(point.id) &&
      (domainId === "all" || context.domain?.id === domainId) &&
      (topicId === "all" || point.topicId === topicId) &&
      (stage === "all" || stats.points.get(point.id).stage === stage)
    );
  });
  return (
    <div className="page library-page">
      <div className="page-heading">
        <div>
          <h1>知识库</h1>
          <p>建立连接，理清原理，让每个知识点都有据可循。</p>
        </div>
        <Button variant="primary" icon="plus" onClick={() => setCreating(true)}>
          添加内容
        </Button>
      </div>
      <LegacySharing />
      <div className="library-layout">
        <aside className="library-tree">
          <button
            className={"tree-item " + (domainId === "all" ? "active" : "")}
            onClick={() => {
              setDomainId("all");
              setTopicId("all");
            }}
          >
            <Icon name="book" size={17} />
            <span>全部知识</span>
            <em>{state.points.length}</em>
          </button>
          <div className="tree-label">知识领域</div>
          {state.domains.map((domain) => (
            <div key={domain.id}>
              <button
                className={
                  "tree-item " +
                  (domainId === domain.id && topicId === "all" ? "active" : "")
                }
                onClick={() => {
                  setDomainId(domain.id);
                  setTopicId("all");
                }}
              >
                <Icon name={domain.icon} size={17} />
                <span>{domain.name}</span>
                <em>
                  {
                    stats.domains.find((row) => row.domain.id === domain.id)
                      ?.total
                  }
                </em>
              </button>
              {domainId === domain.id &&
                state.topics
                  .filter((topic) => topic.domainId === domain.id)
                  .map((topic) => (
                    <button
                      className={
                        "tree-topic " + (topicId === topic.id ? "active" : "")
                      }
                      key={topic.id}
                      onClick={() => setTopicId(topic.id)}
                    >
                      {topic.name}
                    </button>
                  ))}
            </div>
          ))}
        </aside>
        <section className="library-content">
          <div className="library-toolbar">
            <div className="search-field">
              <Icon name="search" size={17} />
              <input
                aria-label="搜索知识库"
                value={search}
                placeholder="搜索知识点、主题…"
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <select
              aria-label="按掌握程度筛选"
              value={stage}
              onChange={(event) => setStage(event.target.value)}
            >
              <option value="all">全部掌握状态</option>
              {Object.entries(STAGES).map(([key, item]) => (
                <option value={key} key={key}>
                  {item.title}
                </option>
              ))}
            </select>
          </div>
          <div className="library-count">
            <strong>
              {stats.index.domains.get(domainId)?.name || "全部知识点"}
            </strong>
            <span>{filtered.length} 个知识点</span>
          </div>
          {filtered.length ? (
            <div className="library-table">
              <div className="library-table-head">
                <span>知识点</span>
                <span>掌握状态</span>
                <span>面试题</span>
                <span />
              </div>
              {filtered.map((point) => {
                const { domain, topic } = stats.index.context(point.id);
                return (
                  <button
                    className="library-table-row"
                    key={point.id}
                    onClick={() =>
                      navigate("library/" + point.id + "?view=cards")
                    }
                  >
                    <div>
                      <span className={"list-icon " + domain.tone}>
                        <Icon name={domain.icon} size={18} />
                      </span>
                      <div>
                        <h3>{point.title}</h3>
                        <p>
                          {domain.name} · {topic.name}
                          {point.sharedBy && " · @" + point.sharedBy}
                        </p>
                      </div>
                    </div>
                    <Stage value={stats.points.get(point.id).stage} />
                    <span>
                      {
                        state.questions.filter((q) => q.pointId === point.id)
                          .length
                      }{" "}
                      道
                    </span>
                    <Icon name="chevron" size={15} />
                  </button>
                );
              })}
            </div>
          ) : (
            <Empty
              icon="search"
              title={search ? "没有找到相关知识点" : "这里还没有符合条件的内容"}
            >
              试试其他关键词，或添加新的知识内容。
            </Empty>
          )}
        </section>
      </div>
      {creating && <CreationForm onClose={() => setCreating(false)} />}
    </div>
  );
}
