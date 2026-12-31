// Keep this separate from the plan. A learner can check one gap without
// assigning a course, changing progress or hiding an already-read dependency.
export function prerequisiteList(foundationId, courses, progress = []) {
  const byId = new Map(courses.map((lesson) => [lesson.id, lesson]));
  const done = new Set(progress.filter((p) => p.completed).map((p) => p.id));
  const entries = new Map();
  const visiting = new Set([foundationId]);
  let incomplete = false;
  function collect(id, next) {
    const lesson = byId.get(id);
    if (!lesson || lesson.pending || visiting.has(id)) {
      incomplete = true;
      return;
    }
    if (entries.has(id)) {
      entries.get(id).next.add(next);
      return;
    }
    visiting.add(id);
    for (const dep of lesson.prerequisites || []) collect(dep, id);
    visiting.delete(id);
    entries.set(id, { lesson, next: new Set([next]), read: done.has(id) });
  }
  const target = byId.get(foundationId);
  for (const dep of target?.prerequisites || []) collect(dep, foundationId);
  const steps = [...entries.values()].map(({ lesson, next, read }) => ({
    lesson,
    next: [...next].map((id) => byId.get(id)),
    read,
  }));
  return {
    steps,
    incomplete: incomplete || !target || Boolean(target.pending),
    unread: steps.filter((s) => !s.read),
  };
}

// The pinned destination must really depend on the current lesson. Never
// treat an arbitrary "from" parameter as a return link.
export function targetLesson(courses, id, fromId) {
  if (!fromId || id === fromId) return null;
  const root = courses.find((course) => course.id === fromId);
  if (!root || root.pending) return null;
  const { incomplete, steps } = prerequisiteList(root.id, courses);
  return !incomplete && steps.some(({ lesson }) => lesson.id === id)
    ? root
    : null;
}
