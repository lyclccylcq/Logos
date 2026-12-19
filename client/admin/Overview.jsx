import { useWorkspace, navigate } from "../context.jsx";
import { Icon, Badge, Button } from "../ui.jsx";
import { validInvite } from "./invites.js";

export default function Overview({ catalog, users, invites }) {
  const { state } = useWorkspace();
  const members = users.filter((u) => u.role !== "admin");
  const active = members.filter((u) => !u.disabled).length;
  const issued = invites.filter(validInvite).length;
  const available = catalog.sources.filter((s) => s.available);
  const additions = available.filter((s) => s.kind === "community");
  const missing = catalog.sources.length - available.length;
  const review = additions.filter((s) => !s.manual && !s.classification).length;
  const subjects = catalog.subjects
    .map((s) => ({
      ...s,
      lessons: catalog.foundations.filter((item) => item.subjectId === s.id)
        .length,
      sections: catalog.sections.filter((item) => item.subjectId === s.id)
        .length,
    }))
    .sort((a, b) => b.lessons + b.sections - a.lessons - a.sections);
  const peak = Math.max(1, ...subjects.map((s) => s.sections + s.lessons));
  const metrics = [
    [
      "members",
      "已启用成员",
      active,
      "共 " + members.length + " 名普通成员",
      "members",
    ],
    [
      "book",
      "可读原文",
      available.length,
      "目录共 " + catalog.sections.length + " 节",
      "library",
    ],
    [
      "plus",
      "小组补充",
      additions.length,
      "已发布到共享库",
      "library?scope=group",
    ],
    [
      "layers",
      "知识点",
      state.points.length,
      state.questions.length + " 道配套题目",
      "cards",
    ],
  ];
  return (
    <div className="page admin-page">
      <div className="page-heading">
        <div>
          <h1>管理概览</h1>
          <p>管理受邀成员，核对共享资料的收录与分类。</p>
        </div>
        <Button
          variant="primary"
          icon="plus"
          onClick={() => navigate("contributions")}
        >
          添加资料
        </Button>
      </div>
      <section className="panel admin-metrics" aria-label="小组概况">
        {metrics.map(([icon, label, n, detail, path]) => (
          <a key={label} href={"#/" + path}>
            <div>
              <Icon name={icon} size={17} />
              {label}
            </div>
            <strong>{n.toLocaleString()}</strong>
            <small>{detail}</small>
          </a>
        ))}
      </section>
      <div className="admin-grid">
        <section className="panel admin-block">
          <header>
            <h2>知识库分布</h2>
            <a href="#/library">
              全部分类 <Icon name="chevron" size={14} />
            </a>
          </header>
          <div className="admin-legend">
            <span>原文章节</span>
            <span>基础课程</span>
          </div>
          {subjects.slice(0, 7).map((s) => (
            <a
              className="admin-bar"
              key={s.id}
              href={"#/library?subject=" + s.id}
              title={
                s.title +
                " · " +
                s.sections +
                " 个原文章节 · " +
                s.lessons +
                " 节基础课程"
              }
            >
              <span>{s.title}</span>
              <div>
                <i style={{ width: (100 * s.sections) / peak + "%" }} />
                <i style={{ width: (100 * s.lessons) / peak + "%" }} />
              </div>
              <b>{s.lessons + s.sections}</b>
            </a>
          ))}
        </section>
        <div className="admin-stack">
          <section className="panel admin-block">
            <header>
              <h2>资料核对</h2>
            </header>
            {[
              ["待核对的自动分类", review, "review"],
              ["正文未就绪", missing, "missing"],
              [
                "补充资料缺图",
                additions.filter((s) => s.unavailableFigures > 0).length,
                "figures",
              ],
            ].map(([name, count, scope]) => (
              <a
                className="admin-line"
                key={scope}
                href={"#/library?scope=" + scope}
              >
                <span>{name}</span>
                <Badge tone={count ? "amber" : "neutral"}>{count} 篇</Badge>
                <Icon name="chevron" size={14} />
              </a>
            ))}
          </section>
          <section className="panel admin-block">
            <header>
              <h2>成员邀请</h2>
              <Icon name="members" />
            </header>
            <p>
              {issued
                ? "最近 100 条邀请中有 " + issued + " 条仍可使用。"
                : "最近的邀请中没有可用链接。"}
            </p>
            <Button icon="plus" onClick={() => navigate("members")}>
              管理邀请
            </Button>
          </section>
        </div>
      </div>
    </div>
  );
}
