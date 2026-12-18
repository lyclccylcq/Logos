import { createHash } from "node:crypto";

export const hash = (value) => createHash("sha256").update(value).digest("hex");
export const additionalSubjects = [
  ["os", "操作系统"],
  ["networks", "计算机网络"],
  ["database", "关系数据库"],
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
    const subjectIds = new Set(
      [...base.sections, ...extra].map((r) => r.subjectId),
    );
    const subjects = [
      ...base.subjects,
      ...additionalSubjects
        .filter((s) => subjectIds.has(s.id))
        .map((s) =>
          base.sections.some((part) => part.subjectId === s.id)
            ? {
                ...s,
                description: "按前置知识和学习阶段整理的基础概念与面试问答。",
              }
            : s,
        ),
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
    // A classification is an editorial change to a published contribution.
    // Keep the original bytes, authorship, section IDs and personal links intact.
    classify(actor, { sourceId, subjectId, stages, version }) {
      function fail(message, status = 400) {
        throw Object.assign(new Error(message), { status, public: true });
      }
      if (actor?.role !== "admin") fail("仅管理员可以调整资料分类。", 403);
      const subject = [...base.subjects, ...additionalSubjects].find(
        (s) => s.id === subjectId,
      );
      if (!subject || typeof sourceId !== "string" || !Array.isArray(stages))
        fail("请选择分类和各章节的学习阶段。");
      database.exec("BEGIN IMMEDIATE");
      try {
        const row = database
          .prepare("SELECT metadata FROM community_sources WHERE id=?")
          .get(sourceId);
        if (!row) fail("只能调整已发布的小组资料。", 404);
        const source = JSON.parse(row.metadata);
        if ((source.classification?.version ?? 0) !== version)
          fail("分类已被修改，请刷新后重新核对。", 409);
        if (
          stages.length !== source.sectionIds.length ||
          !stages.every((stage) => subject.stages.some((s) => s.id === stage))
        )
          fail("请选择每个章节在目标分类下的有效阶段。");
        const read = database.prepare(
          "SELECT metadata FROM community_sections WHERE source_id=? AND id=?",
        );
        const write = database.prepare(
          "UPDATE community_sections SET metadata=? WHERE source_id=? AND id=?",
        );
        source.subjectId = subjectId;
        source.classification = {
          version: version + 1,
          by: actor.username,
          at: Date.now(),
        };
        source.sectionIds.forEach((id, index) => {
          const part = JSON.parse(read.get(sourceId, id).metadata);
          part.subjectId = subjectId;
          part.stage = stages[index];
          for (const note of part.notes || []) {
            if (note.kind === "自动分类 · 待核对")
              note.kind = "原始自动分类依据";
          }
          write.run(JSON.stringify(part), sourceId, id);
        });
        database
          .prepare("UPDATE community_sources SET metadata=? WHERE id=?")
          .run(JSON.stringify(source), sourceId);
        database.exec(
          "UPDATE community_generation SET version=version+1 WHERE id=1",
        );
        database.exec("COMMIT");
        return source.classification;
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
    },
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
