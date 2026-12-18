import { planModes, readingTrack } from "./reading-tracks.mjs";

const DAY = 86400000;
// Plans and activity use a single calendar, even when a device is travelling.
export function studyDay(at = Date.now()) {
  return new Date(at + 8 * 3600000).toISOString().slice(0, 10);
}
export function shiftDay(day, offset) {
  return new Date(Date.parse(day) + offset * DAY).toISOString().slice(0, 10);
}

export function subjectPath(subject, foundations, sections) {
  return subject.stages.flatMap(({ id }) => {
    const inStage = (item) =>
      item.subjectId === subject.id && item.stage === id;
    const parts = sections
      .filter(inStage)
      .sort((a, b) => a.sequence - b.sequence);
    return [
      ...foundations.filter(inStage),
      ...parts.filter((s) => readingTrack(s) !== "questions"),
      ...parts.filter((s) => readingTrack(s) === "questions"),
    ];
  });
}

// Keep every available ID for frozen plans and logs. New assignments use
// candidates() below, after pairing knowledge and questions within each stage.
export function studyCatalog(catalog) {
  const available = new Set(
    catalog.sources.filter((s) => s.available).map((s) => s.id),
  );
  const read = new Map(
    catalog.progress
      .filter((p) => p.completed)
      .map((p) => [p.id, studyDay(p.updatedAt)]),
  );
  const sections = catalog.sections.filter((s) => available.has(s.sourceId));
  const lessons = catalog.subjects
    .flatMap((subject) => subjectPath(subject, catalog.foundations, sections))
    .map((item) => ({
      id: item.id,
      title: item.title,
      subjectId: item.subjectId,
      stage: item.stage,
      track: readingTrack(item),
      foundation: item.kind === "foundation",
      completedOn: read.get(item.id) || null,
    }));
  return {
    subjects: catalog.subjects.map(({ id, title, kind }) => ({
      id,
      title,
      kind,
    })),
    lessons,
  };
}

export function candidates(lessons, subjectIds, mode = "mixed") {
  const selected = new Set(subjectIds);
  return lessons.filter(
    (l) =>
      !l.completedOn &&
      selected.has(l.subjectId) &&
      l.track !== "guide" &&
      (mode === "mixed" || l.track === mode),
  );
}

export function createPlan(catalog, input, today = studyDay()) {
  const { subjectIds, count, days, mode = "mixed" } = input || {};
  if (
    typeof mode !== "string" ||
    !Object.hasOwn(planModes, mode) ||
    !Array.isArray(subjectIds) ||
    !subjectIds.length ||
    subjectIds.length > catalog.subjects.length ||
    new Set(subjectIds).size !== subjectIds.length ||
    subjectIds.some(
      (id) => !catalog.subjects.some((s) => s.id === id && s.kind !== "guide"),
    )
  )
    return null;
  const eligible = candidates(catalog.lessons, subjectIds, mode);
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
    mode,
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

export function planStatus(lessons, plan, today = studyDay()) {
  if (!plan) return null;
  const byId = new Map(lessons.map((l) => [l.id, l]));
  const items = plan.ids.map((id) => byId.get(id)).filter(Boolean);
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
    items,
    total,
    done,
    unread,
    missing: plan.ids.length - total,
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
