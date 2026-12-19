import { contributionSubjects } from "../../shared/contributions.mjs";
import { splitArticle } from "../article-import.mjs";
import { hash } from "../community-library.mjs";
import { fail } from "../input.mjs";

// Model suggestions, reviewed links and handwritten articles resolve the
// same stage IDs. A subject may have more or fewer than five stages.
export function articlePublisher(shared, base) {
  const subjects = contributionSubjects(base).map(({ id, title, stages }) => ({
    id,
    title,
    stages: stages.map(({ id, title }) => ({ id, title })),
  }));
  const stageIds = new Map(
    subjects.map((subject) => [
      subject.id,
      new Set(subject.stages.map((stage) => stage.id)),
    ]),
  );
  const validStage = (id, stage) => stageIds.get(id)?.has(stage) ?? false;

  function validate(decision, count) {
    if (
      typeof decision?.technical !== "boolean" ||
      typeof decision.reason !== "string"
    )
      throw new Error("模型分类结果不完整，请重试或人工归类。");
    if (!decision.technical) return;
    if (!validStage(decision.subjectId, decision.stage))
      throw new Error("模型给出的分类或阶段无效，未发布正文。");
    const levels = decision.sections;
    if (levels === undefined) return;
    if (
      !Array.isArray(levels) ||
      levels.length !== count ||
      !levels.every(
        (item) =>
          Number.isInteger(item?.index) &&
          item.index >= 0 &&
          item.index < count &&
          validStage(decision.subjectId, item.stage),
      ) ||
      new Set(levels.map((item) => item.index)).size !== count
    )
      throw new Error("章节阶段未完整覆盖原文，请重试或人工归类。");
  }

  function publish({
    actor,
    reference,
    body,
    parts,
    decision,
    images,
    reviewed,
    manual = false,
  }) {
    const levels = new Map(
      decision.sections?.map(({ index, stage }) => [index, stage]),
    );
    const sourceId = "shared-" + hash(reference.url).slice(0, 24);
    const lineCount = body.markdown.split("\n").length;
    const source = {
      id: sourceId,
      title: body.title,
      ...(manual ? { manual: true } : {}),
      url: reference.url,
      kind: "community",
      repository: reference.repository || "用户共享 · " + actor.username,
      commit: reference.commit || "",
      path: reference.path || "",
      gitBlob: reference.gitBlob || null,
      subjectId: decision.subjectId,
      sectionIds: parts.map((_, i) => "read-" + sourceId + "-" + (i + 1)),
      sha256: body.rawSha256,
      bodySha256: body.bodySha256,
      retainedCharacters: body.markdown.length,
      lineCount,
      retainedRanges: [{ start: 1, end: lineCount }],
      excludedRanges: [],
      rights: manual
        ? "成员提供的补充资料，仅供受邀小组学习。"
        : "提交者确认有权在受邀小组内共享；来源许可仍以原站为准。",
      submittedBy: actor.username,
      extraction: body.extraction,
      resolution: "community",
      note: manual
        ? "成员按学习阶段手动归类，完整保留提交的正文。"
        : "正文完整保存；分类依据为目录与正文样本，未用模型摘要替换原文。",
      unavailableFigures: images.missing.length,
    };
    const sections = parts.map((p, index) => ({
      id: source.sectionIds[index],
      sourceId,
      subjectId: decision.subjectId,
      stage: levels.get(index) || decision.stage,
      title: p.title,
      originalHeading: p.title,
      sequence: 1e6 + index,
      topicId: "topic-" + sourceId,
      topicTitle: source.title,
      characters: p.markdown.length,
      startLine: body.markdown.slice(0, p.start).split("\n").length,
      endLine: body.markdown.slice(0, p.end).split("\n").length,
      codeBlocks:
        p.markdown
          .split("\n")
          .filter((line) =>
            line.trimStart().startsWith(String.fromCharCode(96).repeat(3)),
          ).length / 2,
      markdown: p.markdown,
      sha256: hash(p.markdown),
      notes: [
        {
          kind: reviewed ? "提交者人工分类" : "自动分类 · 待核对",
          text: decision.reason.slice(0, 800),
        },
        ...(images.missing.length
          ? [
              {
                kind: "配图缺口",
                text: images.missing.length + " 张图片暂未归档，原图链接保留。",
              },
            ]
          : []),
      ],
    }));
    const result = shared.publish(source, sections, actor.id, images.assets);
    return { ...result, firstId: source.sectionIds[0] };
  }

  function manuscript(
    actor,
    { title, markdown, subjectId, stage, rightsConfirmed },
  ) {
    if (rightsConfirmed !== true)
      fail("发布前请确认可在受邀小组内共享此内容。");
    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.length > 150 ||
      typeof markdown !== "string" ||
      !markdown.trim() ||
      markdown.length > 60000
    )
      fail("请填写标题和正文，标题最多 150 字，正文最多 60000 字。");
    if (!validStage(subjectId, stage)) fail("请选择有效的分类和阶段。");
    const parts = splitArticle(markdown);
    if (parts.length > 200) fail("每次最多可发布 200 节，请按专题分篇发布。");
    if (parts.length === 1) parts[0].title = title.trim();
    const digest = hash(markdown);
    return publish({
      actor,
      manual: true,
      reviewed: true,
      parts,
      reference: {
        url: "urn:logos:article:" + digest,
        repository: "小组补充 · " + actor.username,
      },
      body: {
        title: title.trim(),
        markdown,
        rawSha256: digest,
        bodySha256: digest,
        extraction: "markdown",
      },
      decision: {
        subjectId,
        stage,
        reason: "作者在发布时选择了分类和学习阶段。",
      },
      images: { missing: [], assets: [] },
    });
  }
  return { subjects, validStage, validate, publish, manuscript };
}
