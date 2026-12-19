import { useState } from "react";
import { api } from "./api.js";
import { useWorkspace, navigate } from "./context.jsx";
import {
  Icon,
  Badge,
  Button,
  ErrorNotice,
  Empty,
  Modal,
  Field,
} from "./ui.jsx";
import { Reader } from "./reading/Reader.jsx";
import { CreationForm, PointEditor } from "./cards/CardForms.jsx";
import { LegacySharing } from "./cards/LegacySharing.jsx";
import {
  indexWorkspace,
  searchWorkspace,
  DIFFICULTIES,
} from "../shared/learning.mjs";

function Classification({ catalog, source, onClose, refresh }) {
  const { notify } = useWorkspace();
  const [subjectId, setSubject] = useState(source.subjectId);
  const parts = source.sectionIds.map((id) =>
    catalog.sections.find((s) => s.id === id),
  );
  const [stages, setStages] = useState(() => parts.map((s) => s.stage));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const subjects = catalog.categories || catalog.subjects;
  const subject = subjects.find((s) => s.id === subjectId);
  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("admin/classify", {
        sourceId: source.id,
        subjectId,
        stages,
        version: source.classification?.version || 0,
      });
      onClose();
      notify("已更新小组资料的分类和学习阶段");
      await refresh().catch(() => notify("已保存，请刷新页面查看最新分类。"));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title="核对资料分类" onClose={() => !busy && onClose()} wide>
      <form className="modal-body form-stack" onSubmit={save}>
        <strong>{source.title}</strong>
        <p>更改对全组生效，原文、署名和章节关联的笔记及阅读进度都会保留。</p>
        <Field label="知识分类">
          <select
            value={subjectId}
            onChange={(e) => {
              const next = subjects.find((s) => s.id === e.target.value);
              setSubject(next.id);
              setStages(
                stages.map((n) =>
                  next.stages.some((s) => s.id === n) ? n : 0,
                ),
              );
            }}
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </Field>
        {parts.map((part, i) => (
          <Field key={part.id} label={i + 1 + " · " + part.title}>
            <select
              required
              value={stages[i] || ""}
              onChange={(e) =>
                setStages(
                  stages.map((v, j) => (j === i ? Number(e.target.value) : v)),
                )
              }
            >
              <option disabled value="">
                请选择学习阶段
              </option>
              {subject.stages.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id} · {s.title}
                </option>
              ))}
            </select>
          </Field>
        ))}
        <ErrorNotice message={error} />
        <div className="modal-actions">
          <Button type="button" disabled={busy} onClick={onClose}>
            取消
          </Button>
          <Button type="submit" variant="primary" busy={busy}>
            确认分类
          </Button>
        </div>
      </form>
    </Modal>
  );
}

const scopes = [
  ["all", "全部资料"],
  ["group", "小组补充"],
  ["review", "待核对的自动分类"],
  ["foundation", "基础课程"],
  ["missing", "正文未就绪"],
  ["figures", "补充资料缺图"],
];
export function AdminLibrary({ route, catalog, refresh }) {
  const [text, setText] = useState("");
  const [editing, setEditing] = useState(null);
  if (route.id)
    return <Reader key={route.id} id={route.id} catalog={catalog} preview />;
  const { query } = route;
  const scope = query.get("scope") || "all";
  const subject = query.get("subject") || "";
  const rows = [
    ...catalog.sources.filter((s) => s.kind === "community").reverse(),
    ...catalog.foundations,
    ...catalog.sources.filter((s) => s.kind !== "community"),
  ];
  const keyword = text.trim().toLowerCase();
  const byId = new Map(catalog.sections.map((s) => [s.id, s]));
  function matches(item) {
    const group = item.kind === "community";
    if (scope === "group" && !group) return false;
    if (scope === "review" && (!group || item.manual || item.classification))
      return false;
    if (scope === "foundation" && item.kind !== "foundation") return false;
    if (scope === "missing" && item.available !== false) return false;
    if (scope === "figures" && !(group && item.unavailableFigures > 0))
      return false;
    const parts = (item.sectionIds || [])
      .map((id) => byId.get(id))
      .filter(Boolean);
    if (
      subject &&
      item.subjectId !== subject &&
      !parts.some((p) => p.subjectId === subject)
    )
      return false;
    return (
      !keyword ||
      [
        item.title,
        item.submittedBy,
        item.repository,
        ...parts.map((p) => p.title),
      ].some((str) => str?.toLowerCase().includes(keyword))
    );
  }
  const filtered = rows.filter(matches);
  return (
    <div className="page admin-page">
      <div className="page-heading">
        <div>
          <h1>资料管理</h1>
          <p>预览全文与基础课程，核对小组资料的分类与学习阶段。</p>
        </div>
        <Button
          variant="primary"
          icon="plus"
          onClick={() => navigate("contributions")}
        >
          添加资料
        </Button>
      </div>
      <div className="admin-filters">
        <input
          aria-label="搜索资料"
          type="search"
          placeholder="搜索标题、章节或提交人"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <select
          value={subject}
          aria-label="按分类筛选"
          onChange={(e) =>
            navigate("library?scope=" + scope + "&subject=" + e.target.value)
          }
        >
          <option value="">全部分类</option>
          {catalog.subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
        <select
          value={scope}
          aria-label="按资料类型筛选"
          onChange={(e) =>
            navigate("library?scope=" + e.target.value + "&subject=" + subject)
          }
        >
          {scopes.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <section className="panel admin-block">
        <header>
          <h2>资料清单 · {filtered.length}</h2>
          <small>预览不计入学习进度</small>
        </header>
        {!filtered.length && (
          <Empty
            icon="book"
            title="没有符合条件的资料"
            action={
              <Button
                onClick={() => {
                  setText("");
                  navigate("library");
                }}
              >
                查看全部
              </Button>
            }
          />
        )}
        {filtered.map((item) => {
          const group = item.kind === "community";
          const foundation = item.kind === "foundation";
          const subjectId =
            item.subjectId || byId.get(item.sectionIds?.[0])?.subjectId;
          const category = catalog.subjects.find((s) => s.id === subjectId);
          return (
            <div className="admin-row" key={item.id}>
              <Icon name={foundation ? "layers" : "book"} />
              <div>
                <strong>{item.title}</strong>
                <small>
                  {[
                    category?.title,
                    foundation ? "基础课程" : item.sectionIds?.length + " 节",
                    group ? "@" + item.submittedBy : item.repository,
                    item.classification
                      ? "分类已核对"
                      : group && !item.manual
                        ? "待核对分类"
                        : "",
                    item.unavailableFigures > 0
                      ? "缺 " + item.unavailableFigures + " 张配图"
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
              </div>
              <span className="admin-actions">
                {group && (
                  <Button onClick={() => setEditing(item)}>核对分类</Button>
                )}
                {item.available === false ? (
                  <Badge tone="amber">正文未就绪</Badge>
                ) : (
                  <Button
                    icon="eye"
                    onClick={() =>
                      navigate(
                        "library/" + (foundation ? "" : "source-") + item.id,
                      )
                    }
                  >
                    预览
                  </Button>
                )}
              </span>
            </div>
          );
        })}
      </section>
      {editing && (
        <Classification
          source={editing}
          catalog={catalog}
          refresh={refresh}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

export function AdminCards({ id }) {
  const { state } = useWorkspace();
  const [editor, setEditor] = useState(null);
  const [text, setText] = useState("");
  const [shared, setShared] = useState(false);
  const index = indexWorkspace(state);
  const { point, topic, domain } = index.context(id);
  const found = searchWorkspace(state, text);
  const ids = new Set([
    ...found.points.map((p) => p.id),
    ...found.questions.map((q) => q.pointId),
  ]);
  const sharedParents = new Set(
    state.questions.filter((q) => q.sharedBy).map((q) => q.pointId),
  );
  const points = state.points.filter(
    (p) => ids.has(p.id) && (!shared || p.sharedBy || sharedParents.has(p.id)),
  );
  const questions = state.questions.filter((q) => q.pointId === id);
  const close = () => setEditor(null);
  return (
    <div className="page admin-page">
      <div className="page-heading">
        <div>
          <h1>卡片管理</h1>
          <p>可维护全组共享的知识点和面试题。内置卡片仅供预览。</p>
        </div>
        <Button
          variant="primary"
          icon="plus"
          onClick={() =>
            setEditor({
              initialKind: point ? "question" : "point",
              pointId: point?.id,
            })
          }
        >
          {point ? "添加面试题" : "添加内容"}
        </Button>
      </div>
      {!point ? (
        <>
          <LegacySharing />
          <div className="admin-filters">
            <input
              type="search"
              aria-label="搜索卡片"
              placeholder="搜索知识点、主题或题目"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <select
              aria-label="按卡片来源筛选"
              value={shared ? "shared" : "all"}
              onChange={(e) => setShared(e.target.value === "shared")}
            >
              <option value="all">全部卡片</option>
              <option value="shared">含小组共享</option>
            </select>
          </div>
          <section className="panel admin-block">
            <header>
              <h2>知识点 · {points.length}</h2>
            </header>
            {!points.length && (
              <Empty icon="layers" title="没有符合条件的卡片" />
            )}
            {points.map((p) => {
              const { domain, topic } = index.context(p.id);
              return (
                <a className="admin-row" key={p.id} href={"#/cards/" + p.id}>
                  <Icon name="layers" />
                  <div>
                    <strong>{p.title}</strong>
                    <small>
                      {domain?.name} · {topic?.name}
                    </small>
                  </div>
                  {p.sharedBy ? (
                    <Badge tone="indigo">@{p.sharedBy}</Badge>
                  ) : sharedParents.has(p.id) ? (
                    <Badge>含共享题目</Badge>
                  ) : null}
                  <Icon name="chevron" />
                </a>
              );
            })}
          </section>
        </>
      ) : (
        <>
          <div className="admin-preview">
            <button onClick={() => navigate("cards")}>返回卡片管理</button> ·
            预览不记录浏览或掌握状态
          </div>
          <section className="panel admin-block admin-copy">
            <small>
              {domain?.name} · {topic?.name}
              {point.sharedBy ? " · @" + point.sharedBy : ""}
            </small>
            <header>
              <h2>{point.title}</h2>
              {point.sharedBy && point.canEdit && (
                <Button icon="edit" onClick={() => setEditor({ point })}>
                  编辑知识点
                </Button>
              )}
            </header>
            <p>{point.summary}</p>
            {point.explanation !== point.summary && <p>{point.explanation}</p>}
            {point.principles?.length > 0 && (
              <ul>
                {point.principles.map((v, i) => (
                  <li key={i}>{v}</li>
                ))}
              </ul>
            )}
            {point.example && <p>{point.example}</p>}
            {point.code && (
              <pre>
                <code>{point.code}</code>
              </pre>
            )}
            {point.misconceptions?.length > 0 && (
              <>
                <h3>常见误区</h3>
                <ul>
                  {point.misconceptions.map((v, i) => (
                    <li key={i}>{v}</li>
                  ))}
                </ul>
              </>
            )}
          </section>
          <section className="panel admin-block admin-copy">
            <header>
              <h2>面试题 · {questions.length}</h2>
            </header>
            {questions.map((q) => (
              <article key={q.id}>
                <small>
                  {DIFFICULTIES[q.difficulty]}
                  {q.sharedBy ? " · @" + q.sharedBy : ""}
                </small>
                <header>
                  <h3>{q.text}</h3>
                  {q.sharedBy && q.canEdit && (
                    <Button
                      icon="edit"
                      onClick={() =>
                        setEditor({
                          initialKind: "question",
                          pointId: id,
                          question: q,
                        })
                      }
                    >
                      编辑题目
                    </Button>
                  )}
                </header>
                <p>{q.reference}</p>
                {q.hints?.length > 0 && <p>提示 · {q.hints.join(" / ")}</p>}
              </article>
            ))}
          </section>
        </>
      )}
      {editor?.point ? (
        <PointEditor point={editor.point} onClose={close} />
      ) : (
        editor && <CreationForm {...editor} onClose={close} />
      )}
    </div>
  );
}
