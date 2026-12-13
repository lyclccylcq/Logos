import { createHash } from "node:crypto";

export const hash = (value) => createHash("sha256").update(value).digest("hex");
export const additionalSubjects = [
  ["os", "操作系统"],
  ["networks", "计算机网络"],
  ["database", "关系数据库"],
  ["android", "Android 开发"],
  ["algorithms", "数据结构与算法"],
  ["engineering", "设计模式与工程质量"],
].map(([id, title]) => ({
  id,
  title,
  description: "用户提交的完整技术资料，按前置关系和学习阶段阅读。",
  prerequisites: [],
  stages: ["概念入门", "基本原理", "关键机制", "实战与排查", "实现与边界"].map(
    (title, index) => ({ id: index + 1, title, description: title }),
  ),
}));

export function communityLibrary(database, base) {
  database.exec(`CREATE TABLE IF NOT EXISTS community_sources(id TEXT PRIMARY KEY,url TEXT NOT NULL UNIQUE,metadata TEXT NOT NULL,created_by TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS community_sections(id TEXT PRIMARY KEY,source_id TEXT NOT NULL,metadata TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS community_generation(id INTEGER PRIMARY KEY CHECK(id=1),version INTEGER NOT NULL);
    INSERT OR IGNORE INTO community_generation VALUES(1,0);`);
  let version = -1,
    cached;
  function current() {
    const next = database
      .prepare("SELECT version FROM community_generation WHERE id=1")
      .get().version;
    if (next === version) return cached;
    const sources = database
      .prepare("SELECT metadata FROM community_sources ORDER BY rowid")
      .all()
      .map((r) => JSON.parse(r.metadata));
    const extra = database
      .prepare("SELECT metadata FROM community_sections ORDER BY rowid")
      .all()
      .map((r) => JSON.parse(r.metadata));
    const subjectIds = new Set(extra.map((r) => r.subjectId));
    const subjects = [
      ...base.subjects,
      ...additionalSubjects.filter((s) => subjectIds.has(s.id)),
    ];
    const sections = [...base.sections.map((s) => ({ ...s })), ...extra];
    for (const subject of subjects) {
      const rows = sections
        .filter((s) => s.subjectId === subject.id)
        .sort(
          (a, b) =>
            a.stage - b.stage || (a.sequence || 1e6) - (b.sequence || 1e6),
        );
      rows.forEach((s, index) => {
        s.sequence = index + 1;
        s.previousId = rows[index - 1]?.id || null;
        s.nextId = rows[index + 1]?.id || null;
      });
    }
    cached = {
      ...base,
      subjects,
      sections,
      sources: [...base.sources, ...sources],
      topics: [
        ...base.topics,
        ...sources.map((s) => ({
          id: "topic-" + s.id,
          title: s.title,
          subjectId: s.subjectId,
        })),
      ],
      coverage: [
        ...(base.coverage || []),
        ...sources.map((s) => ({
          title: s.title,
          repository: s.repository,
          sourceId: s.id,
          status: "community",
          url: s.url,
          manual: s.manual,
          reason: s.manual
            ? "小组成员发布的补充资料，按作者选择的分类收录。"
            : "用户授权在受邀小组内共享的完整原文；自动分类与原文分别保留。",
        })),
      ],
    };
    version = next;
    return cached;
  }
  return {
    current,
    existing(url) {
      return current().sources.find((s) => {
        try {
          return new URL(s.url).href === new URL(url).href;
        } catch {
          return false;
        }
      });
    },
    publish(source, parts, userId, assets = []) {
      if (this.existing(source.url))
        return { duplicate: true, sourceId: this.existing(source.url).id };
      database.exec("BEGIN IMMEDIATE");
      try {
        database
          .prepare("INSERT INTO community_sources VALUES(?,?,?,?)")
          .run(source.id, source.url, JSON.stringify(source), userId);
        for (const part of parts) {
          const { markdown, ...meta } = part;
          database
            .prepare("INSERT INTO community_sections VALUES(?,?,?)")
            .run(part.id, source.id, JSON.stringify(meta));
          database
            .prepare("INSERT INTO reading_sections VALUES(?,?,?)")
            .run(part.id, source.id, markdown);
        }
        database.prepare("INSERT INTO reading_documents VALUES(?,?,?)").run(
          source.id,
          JSON.stringify({
            id: source.id,
            rawSha256: source.sha256,
            bodySha256: source.bodySha256,
            markdown: parts.map((p) => p.markdown).join(""),
            sections: parts.map((p) => ({ id: p.id, markdown: p.markdown })),
          }),
          "community-v1",
        );
        for (const asset of assets)
          database
            .prepare(
              "INSERT OR IGNORE INTO reading_assets(id,url,mime,content,sha256) VALUES(?,?,?,?,?)",
            )
            .run(
              hash(asset.url),
              asset.url,
              asset.mime,
              asset.content,
              hash(asset.content),
            );
        database
          .prepare(
            "UPDATE community_generation SET version=version+1 WHERE id=1",
          )
          .run();
        database.exec("COMMIT");
        return { duplicate: false, sourceId: source.id };
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
    },
  };
}
