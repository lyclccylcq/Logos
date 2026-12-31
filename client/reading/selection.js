import {
  isQuestion,
  isSupplement,
  readingArea,
  readingAreas,
} from "../../shared/reading-tracks.mjs";

// The server resolves final reading order. Never sort neighbours independently here.
export function readerSelection({
  catalog,
  id,
  data,
  bank,
  fullSource,
  archive,
  preview,
  practicePart,
  planIds,
}) {
  const lessons = [...(catalog.foundations || []), ...catalog.sections];
  const listed = lessons.find((s) => s.id === id);
  const meta = fullSource ? null : listed ? { ...data, ...listed } : data;
  const foundation = meta?.kind === "foundation";
  const subject = meta
    ? catalog.subjects.find((s) => s.id === meta.subjectId)
    : null;
  const stage =
    meta && isSupplement(meta)
      ? { title: "延伸阅读" }
      : subject?.stages.find((s) => s.id === meta.stage);
  const area = meta && readingArea(meta);
  const chapter = meta?.chapter || stage?.title;
  const siblings =
    foundation && meta.chapter
      ? (catalog.foundations || []).filter(
          (item) =>
            item.shelf === meta.shelf &&
            item.subjectId === meta.subjectId &&
            item.chapter === meta.chapter,
        )
      : [];
  const raw = data ? (fullSource ? data.sections : [data]) : [];
  const interview = fullSource
    ? raw.every(isQuestion) || (bank && raw.some(isQuestion))
    : isQuestion(meta);
  const parts =
    fullSource && !archive && !preview
      ? raw.filter((part) => isQuestion(part) === interview)
      : raw;
  const path = !preview && interview ? "bank" : "library";
  // Keep incomplete source slots in the archive and in previously saved
  // plans. Ordinary next/previous navigation skips them in either direction.
  const neighbor = (direction) => {
    const seen = new Set();
    let id = meta?.[direction];
    while (id && !seen.has(id)) {
      seen.add(id);
      const item = lessons.find(
        (s) => s.id === id && isQuestion(s) === interview,
      );
      if (!item?.pending) return item;
      id = item[direction];
    }
  };
  const planned = planIds && !interview && !fullSource;
  let previous = neighbor("previousId"),
    next = neighbor("nextId");
  if (!catalog.javaUpPrimary && meta?.kind === "javaup" && !planned) {
    const available = new Set(
      catalog.sources.filter((s) => s.available).map((s) => s.id),
    );
    const order = catalog.sections.filter(
      (row) =>
        row.kind === "javaup" &&
        row.module === meta.module &&
        available.has(row.sourceId),
    );
    const index = order.findIndex((row) => row.id === meta.id);
    if (index >= 0) {
      previous = order[index - 1];
      next = order[index + 1];
    }
  }
  if (planned) {
    const available = new Set(
      catalog.sources.filter((s) => s.available).map((s) => s.id),
    );
    const byId = new Map(
      lessons
        .filter(
          (l) =>
            (!catalog.javaUpPrimary || (l.shelf === "main" && !l.sample)) &&
            (l.kind === "foundation" ||
              (!isQuestion(l) && available.has(l.sourceId))),
        )
        .map((l) => [l.id, l]),
    );
    const order = planIds.map((id) => byId.get(id)).filter(Boolean);
    const index = order.findIndex((l) => l.id === id);
    previous = order[index - 1];
    next = order[index + 1];
  }
  const neighborLabel = (item, forward) => {
    if (planned) return forward ? "计划下一节" : "计划上一节";
    const areaChange = readingArea(item) !== area;
    const direction = interview
      ? forward
        ? "下一题"
        : "上一题"
      : forward
        ? "下一节"
        : "上一节";
    if (areaChange)
      return (forward ? "进入" : "返回") + readingAreas[readingArea(item)];
    if (item.chapter && item.chapter !== chapter)
      return direction + " · " + item.chapter;
    return direction;
  };
  const part =
    Number.isInteger(practicePart) && practicePart > 0
      ? meta?.bridge?.parts?.[practicePart - 1]
      : null;
  const targets =
    interview && meta?.bridge?.primary
      ? (part || meta.bridge).primary
      : meta?.preparation
        ? [meta.preparation]
        : null;
  const introductions = ["main", "interview"].includes(meta?.shelf)
    ? []
    : targets
      ? targets.flatMap(({ id, heading }) => {
          const course = catalog.foundations?.find((item) => item.id === id);
          return course ? [{ ...course, heading }] : [];
        })
      : !meta || foundation || isSupplement(meta)
        ? []
        : (catalog.foundations || []).filter(
            (course) =>
              meta.subjectId === course.subjectId &&
              (meta.guide
                ? course.id === meta.guide.foundationId
                : course.stages.includes(meta.stage)),
          );
  const similar =
    !fullSource && meta?.topicId
      ? catalog.sections.filter(
          (s) =>
            s.id !== meta.id &&
            s.shelf === meta.shelf &&
            !s.sample &&
            s.topicId === meta.topicId &&
            isQuestion(s) === interview,
        )
      : [];
  return {
    lessons,
    meta,
    foundation,
    subject,
    stage,
    area,
    chapter,
    siblings,
    interview,
    parts,
    path,
    previous,
    next,
    neighborLabel,
    introductions,
    activePart: part ? practicePart : 0,
    similar,
  };
}
