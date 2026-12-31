import { isQuestion, readingArea, readingAreas } from "./reading-tracks.mjs";
import { planPreview } from "./plan-preview.mjs";
const DAY = 86400000;
// Plans and activity use a single calendar, even when a device is travelling.
export const studyTimeZone = "Asia/Shanghai";
export function studyDay(at = Date.now()) {
  return new Date(at + 8 * 3600000).toISOString().slice(0, 10);
}
export function shiftDay(day, offset) {
  return new Date(Date.parse(day) + offset * DAY).toISOString().slice(0, 10);
}

// Within a subject, finish each kind of reading before starting the next.
// Keep pinned stage IDs for original references and use them as the fallback
// for new submissions without a curated chapter.
export function subjectGroups(subject, foundations, sections, bank = false) {
  const stages = new Map(
    subject.stages.map((stage, i) => [stage.id, { ...stage, order: i }]),
  );
  const byStage = (a, b) =>
    // New practice chapters follow established questions without renumbering
    // the original sections. Their own order follows the authored course.
    Number(!!a.practicalChapter) - Number(!!b.practicalChapter) ||
    (a.practicalChapter ? a.sequence - b.sequence : 0) ||
    (stages.get(a.stage)?.order ?? Infinity) -
      (stages.get(b.stage)?.order ?? Infinity) ||
    a.sequence - b.sequence;
  const local = (row) => row.subjectId === subject.id;
  const rows = [
    ...(bank ? [] : foundations.filter(local)),
    ...sections
      .filter((row) => local(row) && isQuestion(row) === bank)
      .sort(byStage),
  ];
  const areas = new Map(
    Object.keys(readingAreas).map((key) => [key, new Map()]),
  );
  for (const row of rows) {
    const area = readingArea(row);
    const chapters = areas.get(area);
    const stage = stages.get(row.stage);
    const title =
      area === "extra"
        ? readingAreas.extra
        : row.chapter || stage?.title || subject.title;
    if (!chapters.has(title))
      chapters.set(title, {
        id: area + "-" + row.id,
        area,
        title,
        description:
          !row.chapter && area === "article" ? stage?.description : undefined,
        items: [],
      });
    chapters.get(title).items.push(row);
  }
  return Array.from(areas.values()).flatMap((groups) => [...groups.values()]);
}

export function subjectPath(subject, foundations, sections, bank = false) {
  return subjectGroups(subject, foundations, sections, bank).flatMap(
    (group) => group.items,
  );
}

// The same stage order as the reader. Unavailable documents and repeated
// prerequisite links must never turn into assignments.
export function studyCatalog(catalog) {
  const available = new Set(
    catalog.sources.filter((s) => s.available).map((s) => s.id),
  );
  const read = new Map(
    catalog.progress
      .filter((p) => p.completed)
      .map((p) => [p.id, studyDay(p.updatedAt)]),
  );
  const sections = catalog.sections.filter(
    (s) => !s.sample && available.has(s.sourceId),
  );
  if (catalog.javaUpPrimary) {
    const primary = sections
      .filter((r) => r.shelf === "main")
      .sort((a, b) => a.upOrder - b.upOrder);
    const lessons = primary
      .filter((r) => !isQuestion(r))
      .map((r) => ({
        id: r.id,
        title: r.title,
        subjectId: "javaup-" + r.module,
        moduleTitle: r.moduleTitle,
        chapter: r.chapter,
        javaUp: true,
        foundation: false,
        minutes: Math.max(1, Math.ceil(r.characters / 250)),
        completedOn: read.get(r.id) || null,
      }));
    const subjects = new Map(lessons.map((l) => [l.subjectId, l.moduleTitle]));
    return {
      planningVersion: 2,
      javaUpPrimary: true,
      subjects: [...subjects].map(([id, title]) => ({ id, title })),
      lessons,
      questions: sections
        .filter(
          (r) =>
            (r.shelf === "main" || r.shelf === "interview") && isQuestion(r),
        )
        .map((r) => ({
          id: r.id,
          title: r.title,
          subjectId: r.module ? "javaup-" + r.module : r.subjectId,
          completedOn: read.get(r.id) || null,
        })),
    };
  }
  const ordered = (bank) =>
    catalog.subjects
      .flatMap((subject) =>
        subjectPath(subject, catalog.foundations, sections, bank),
      )
      .map(
        ({
          id,
          title,
          subjectId,
          kind,
          chapter,
          readingMinutes,
          summary,
          characters,
          pending,
          prerequisites,
        }) => ({
          id,
          title,
          subjectId,
          foundation: kind === "foundation",
          ...(pending && { pending }),
          ...(!bank && {
            chapter,
            ...(prerequisites?.length && { prerequisites }),
            minutes:
              readingMinutes ||
              (characters
                ? Math.max(1, Math.ceil(characters / 250))
                : undefined),
            summary: kind === "foundation" ? summary : undefined,
          }),
          completedOn: read.get(id) || null,
        }),
      );
  return {
    planningVersion: 2,
    subjects: catalog.subjects.map(({ id, title }) => ({ id, title })),
    lessons: ordered(false),
    questions: ordered(true),
  };
}

export function candidates(lessons, subjectIds, tutorialsOnly = false) {
  const selected = new Set(subjectIds);
  return lessons.filter(
    (l) =>
      !l.pending &&
      !l.completedOn &&
      selected.has(l.subjectId) &&
      (!tutorialsOnly || l.foundation),
  );
}

export function createPlan(catalog, input, today = studyDay()) {
  const { count, days, program } = input || {};
  const draft =
    program === undefined ? null : planPreview(catalog.lessons, input);
  if (program !== undefined && (!draft || draft.incomplete)) return null;
  const subjectIds = draft?.ids || input?.subjectIds;
  if (
    !Array.isArray(subjectIds) ||
    !subjectIds.length ||
    subjectIds.length > catalog.subjects.length ||
    new Set(subjectIds).size !== subjectIds.length ||
    subjectIds.some((id) => !catalog.subjects.some((s) => s.id === id))
  )
    return null;
  const tutorialsOnly =
    (!catalog.javaUpPrimary && draft && program !== "custom") ||
    input.tutorialsOnly === true;
  const eligible =
    draft?.pool || candidates(catalog.lessons, subjectIds, tutorialsOnly);
  if (
    !Number.isSafeInteger(count) ||
    count < 1 ||
    count > eligible.length ||
    !Number.isSafeInteger(days) ||
    days < 1 ||
    days > 365
  )
    return null;
  return {
    subjectIds,
    ...(draft && { program }),
    ...(program === "custom" && { order: input.order || "rotate" }),
    ...(draft?.skipped.length && { knownIds: draft.skipped.map((l) => l.id) }),
    ...(tutorialsOnly && { tutorialsOnly }),
    start: today,
    days,
    ids: eligible.slice(0, count).map((l) => l.id),
  };
}

export function dailyGoal(total, before, days, elapsed) {
  // Redistribute unfinished work over the days left. Allow rest days for
  // sparse schedules and learners already ahead of the planned pace.
  const due = Math.ceil((total * Math.min(elapsed, days)) / days);
  const pace = Math.ceil((total - before) / Math.max(1, days - elapsed + 1));
  return Math.max(0, Math.min(due - before, pace));
}

export function planStatus(lessons, plan, today = studyDay(), questions = []) {
  if (!plan) return null;
  const byId = new Map(lessons.map((l) => [l.id, l]));
  const items = plan.ids.map((id) => byId.get(id)).filter(Boolean);
  // The saved ID list is immutable. Old mixed plans no longer assign bank
  // items, but their progress and log entries are still available.
  const bankIds = new Set(questions.map((q) => q.id));
  const moved = plan.ids.filter((id) => bankIds.has(id)).length;
  const total = items.length;
  const unread = items.filter((l) => !l.completedOn);
  const done = total - unread.length;
  const todayDone = items.filter((l) => l.completedOn === today).length;
  const elapsed = Math.max(
    1,
    1 + (Date.parse(today) - Date.parse(plan.start)) / DAY,
  );
  const goal = dailyGoal(total, done - todayDone, plan.days, elapsed);
  const queue = unread.slice(0, Math.max(0, goal - todayDone));
  return {
    total,
    done,
    unread,
    moved,
    missing: plan.ids.length - total - moved,
    todayDone,
    goal,
    queue,
    elapsed,
    end: shiftDay(plan.start, plan.days - 1),
    overdue: elapsed > plan.days && unread.length > 0,
  };
}

// Preview the schedule assuming today's queue is completed as planned.
export function forecast(plan, status) {
  const days = [];
  let offset = status.queue.length;
  for (
    let i = status.elapsed + 1;
    i <= plan.days && offset < status.unread.length;
    i++
  ) {
    const n = dailyGoal(status.total, status.done + offset, plan.days, i);
    days.push({
      date: shiftDay(plan.start, i - 1),
      items: status.unread.slice(offset, offset + n),
    });
    offset += n;
  }
  return days;
}

export function activityByDay(events, attempts) {
  const result = {};
  const entry = (day) => (result[day] ??= { ids: [], answers: 0 });
  for (const { day, id } of events) entry(day).ids.push(id);
  for (const attempt of attempts) {
    if (attempt.source !== "example" && Number.isFinite(attempt.at))
      entry(studyDay(attempt.at)).answers++;
  }
  return result;
}

export function studyCalendar(activity, today) {
  const start = shiftDay(today, -364);
  const days = Array.from({ length: 365 }, (_, i) => {
    const day = shiftDay(start, i);
    const { ids = [], answers = 0 } = activity[day] || {};
    const count = ids.length + answers;
    return {
      day,
      ids,
      answers,
      count,
      level:
        count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4,
    };
  });
  let streak = 0;
  for (
    let day = days.at(-1).count ? today : shiftDay(today, -1);
    activity[day];
    day = shiftDay(day, -1)
  ) {
    if (!activity[day].ids.length && !activity[day].answers) break;
    streak++;
  }
  return { days, streak, active: days.filter((d) => d.count).length };
}
