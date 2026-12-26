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
            item.subjectId === meta.subjectId && item.chapter === meta.chapter,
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
  const neighbor = (id) =>
    lessons.find((s) => s.id === id && isQuestion(s) === interview);
  const previous = neighbor(meta?.previousId),
    next = neighbor(meta?.nextId);
  const neighborLabel = (item, forward) => {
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
  const introductions =
    !meta || foundation || interview || isSupplement(meta)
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
    similar,
  };
}
