import { useEffect, useState } from "react";
import { useWorkspace, navigate } from "../context.jsx";
import { Icon, Button, Stage, Empty } from "../ui.jsx";
import { STAGES, searchWorkspace } from "../../shared/learning.mjs";
import { CreationForm } from "./CardForms.jsx";
import { LegacySharing } from "./LegacySharing.jsx";
import PointDetail from "./PointDetail.jsx";

export default function CardLibrary({ pointId, query }) {
  const { state, stats } = useWorkspace();
  const [domainId, setDomainId] = useState(query.get("domain") || "all");
  const [topicId, setTopicId] = useState(query.get("topic") || "all");
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState("all");
  const [creating, setCreating] = useState(false);
  useEffect(() => {
    setDomainId(query.get("domain") || "all");
    setTopicId(query.get("topic") || "all");
  }, [query.toString()]);
  const filters = (domain, topic) => {
    const params = new URLSearchParams({ view: "cards", domain });
    if (topic && topic !== "all") params.set("topic", topic);
    return params.toString();
  };
  if (pointId) {
    const domain = query.get("domain");
    const topic = query.get("topic");
    const context = stats.index.context(pointId);
    const exactList =
      (domain === "all" || domain === context.domain?.id) &&
      (!topic || topic === context.topic?.id);
    return (
      <PointDetail
        key={pointId}
        id={pointId}
        cardList={exactList ? "library?" + filters(domain, topic) : undefined}
      />
    );
  }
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
              {state.topics.find((t) => t.id === topicId)?.name ||
                stats.index.domains.get(domainId)?.name ||
                "全部知识点"}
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
                      navigate(
                        "library/" +
                          point.id +
                          "?" +
                          filters(domainId, topicId),
                      )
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
