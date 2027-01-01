import { useEffect, useState } from "react";
import { useWorkspace } from "../context.jsx";
import { Button, Field, Modal, ErrorNotice } from "../ui.jsx";
import { DIFFICULTIES } from "../../shared/learning.mjs";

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
              ? "旧卡片的修改保存在当前账号。"
              : "发布后，所有受邀成员都能学习这些内容。笔记和回答仍保存在当前账号。"}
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
                placeholder="先说明是什么，再写基本原理和常用操作。"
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
          ["explanation", "基本原理与用法", 5],
          ["principles", "底层原理（每行一条）", 5],
          ["example", "简短示例（选填）", 3],
          ["code", "代码示例（选填）", 6],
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
