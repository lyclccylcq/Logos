import { findPath, learningPaths } from "./learning-paths.mjs";

// A saved plan contains IDs, never a live query. Everything below runs before
// saving. Recompute with the signed-in reader's current catalog on the server.
export function pathOptions(lessons) {
  const available = new Set(lessons.filter((l) => !l.pending).map((l) => l.id));
  return learningPaths(lessons).filter((route) =>
    route.stages.every((s) => s.ids.every((id) => available.has(id))),
  );
}

function guided(lessons, route) {
  const byId = new Map(lessons.map((l) => [l.id, l]));
  const pool = [];
  const seen = new Set();
  const stages = [];
  const subjects = new Set();
  for (const stage of route.stages) {
    const items = stage.ids.map((id) => byId.get(id));
    if (
      items.some((item) => (!item?.foundation && !item?.javaUp) || item.pending)
    )
      return null;
    for (const lesson of items) {
      if (
        seen.has(lesson.id) ||
        lesson.prerequisites?.some((dep) => !seen.has(dep))
      )
        return null;
      seen.add(lesson.id);
      subjects.add(lesson.subjectId);
      if (!lesson.completedOn) pool.push(lesson);
    }
    const unread = items.filter((l) => !l.completedOn);
    stages.push({ ...stage, items, unread, end: pool.length });
  }
  const ids = [...subjects].filter((subject) =>
    pool.some((item) => item.subjectId === subject),
  );
  return { pool, stages, ids, external: [], skipped: [], incomplete: false };
}

function custom(
  lessons,
  { subjectIds, tutorialsOnly, knownIds = [], order = "rotate" },
) {
  if (
    !["rotate", "focus"].includes(order) ||
    !Array.isArray(subjectIds) ||
    subjectIds.length > lessons.length ||
    (tutorialsOnly !== undefined && typeof tutorialsOnly !== "boolean") ||
    new Set(subjectIds).size !== subjectIds.length ||
    !Array.isArray(knownIds) ||
    knownIds.length > lessons.length ||
    new Set(knownIds).size !== knownIds.length
  )
    return null;
  const selected = new Set(subjectIds);
  const eligible = lessons.filter((l) => !l.completedOn && !l.pending);
  const targets = eligible.filter(
    (l) => selected.has(l.subjectId) && (!tutorialsOnly || l.foundation),
  );
  if (new Set(targets.map((l) => l.subjectId)).size !== selected.size)
    return null;
  const desired = new Set(targets.map((l) => l.id));
  const byId = new Map(lessons.map((l) => [l.id, l]));
  const included = new Set();
  let incomplete = false;
  // Follow explicit course requirements only. A domain recommendation is not
  // a reason to assign an entire second domain to a beginner.
  function collect(item) {
    if (included.has(item.id)) return;
    included.add(item.id);
    for (const id of item.prerequisites || []) {
      const dependency = byId.get(id);
      if (!dependency || dependency.pending || !dependency.foundation)
        incomplete = true;
      else collect(dependency);
    }
  }
  for (const item of targets) collect(item);
  const external = eligible.filter(
    (l) => included.has(l.id) && !desired.has(l.id),
  );
  const known = new Set(knownIds);
  if (knownIds.some((id) => !external.some((l) => l.id === id))) return null;
  const skipped = external.filter((l) => known.has(l.id));
  const assigned = eligible.filter(
    (l) => included.has(l.id) && !known.has(l.id),
  );
  const available = new Set(assigned.map((l) => l.id));
  const ordered = new Map(subjectIds.map((id) => [id, []]));
  const previous = new Map();
  for (const item of assigned) {
    if (!ordered.has(item.subjectId)) ordered.set(item.subjectId, []);
    const items = ordered.get(item.subjectId);
    if (items.length) previous.set(item.id, items[items.length - 1]);
    items.push(item);
  }

  // Trace through completed / individually waived lessons. An older reader may
  // have finished the middle of a chain before its first lesson was added.
  const needed = new Map();
  const visiting = new Set();
  function prerequisites(item) {
    if (needed.has(item.id)) return needed.get(item.id);
    if (visiting.has(item.id)) {
      incomplete = true;
      return [];
    }
    visiting.add(item.id);
    const parents = new Set();
    for (const id of item.prerequisites || []) {
      const parent = byId.get(id);
      if (!parent) continue;
      if (available.has(id)) parents.add(parent);
      else for (const ancestor of prerequisites(parent)) parents.add(ancestor);
    }
    visiting.delete(item.id);
    needed.set(item.id, [...parents]);
    return needed.get(item.id);
  }
  const pool = [];
  const emitted = new Set();
  for (const item of assigned) prerequisites(item);
  // Only consult dependencies of a target that is next in its own subject.
  // A later transaction lesson must not bring SQL into the first Java round.
  function nextStep(item) {
    if (visiting.has(item.id)) return null;
    visiting.add(item.id);
    const before = previous.get(item.id);
    const missing =
      before && !emitted.has(before.id)
        ? before
        : needed.get(item.id).find((p) => !emitted.has(p.id));
    const step = missing ? nextStep(missing) : item;
    visiting.delete(item.id);
    return step;
  }
  const queues = subjectIds.map((id) => ({
    id,
    items: ordered.get(id),
    index: 0,
  }));
  while (pool.length < assigned.length) {
    const before = pool.length;
    const used = new Set();
    for (const queue of queues) {
      while (
        queue.index < queue.items.length &&
        emitted.has(queue.items[queue.index].id)
      )
        queue.index++;
      const target = queue.items[queue.index];
      if (!target) continue;
      const step = nextStep(target);
      if (!step) continue;
      if (
        order === "rotate" &&
        (used.has(step.subjectId) ||
          (selected.has(step.subjectId) && step.subjectId !== queue.id))
      )
        continue;
      emitted.add(step.id);
      pool.push(step);
      used.add(step.subjectId);
      if (order === "focus") break;
    }
    if (before === pool.length) {
      incomplete = true;
      break;
    }
  }
  return { pool, stages: [], ids: subjectIds, external, skipped, incomplete };
}

export function planPreview(lessons, input) {
  if (!input || typeof input.program !== "string") return null;
  if (input.program === "custom") return custom(lessons, input);
  const route = findPath(input.program, lessons);
  return route &&
    (input.knownIds === undefined ||
      (Array.isArray(input.knownIds) && !input.knownIds.length))
    ? guided(lessons, route)
    : null;
}

export function coverage(preview, count) {
  const { pool, ids } = preview;
  const items = pool.slice(0, count);
  const position = new Map();
  const counts = new Map();
  for (const [index, item] of pool.entries()) {
    if (!position.has(item.subjectId)) position.set(item.subjectId, index + 1);
    if (index < count)
      counts.set(item.subjectId, (counts.get(item.subjectId) || 0) + 1);
  }
  const absent = ids.filter((id) => !counts.has(id));
  const allBy =
    ids.length && ids.every((id) => position.has(id))
      ? Math.max(...ids.map((id) => position.get(id)))
      : 0;
  const added = items.filter((l) => !ids.includes(l.subjectId));
  return { items, counts, absent, allBy, added, position };
}
