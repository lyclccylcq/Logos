import { useState } from "react";
import { useWorkspace, navigate } from "../context.jsx";
import { Icon, Badge, Button, Empty } from "../ui.jsx";
import { CreationForm, PointEditor } from "../cards/CardForms.jsx";
import { LegacySharing } from "../cards/LegacySharing.jsx";
import {
  indexWorkspace,
  searchWorkspace,
  DIFFICULTIES,
} from "../../shared/learning.mjs";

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
