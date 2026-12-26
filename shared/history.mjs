import { studyDay } from "./study.mjs";

export const historySources = ["all", "personal", "example", "ai"];
export function matchesSource(item, source) {
  if (source === "all") return true;
  return source === "personal"
    ? item.source !== "example"
    : item.source === source;
}

// Use exactly the same aggregation when an older server returns full records.
export function activitySummary(attempts) {
  const groups = Object.fromEntries(
    historySources.map((key) => [
      key,
      { count: 0, scored: 0, sum: 0, days: {} },
    ]),
  );
  for (const item of attempts) {
    const day = studyDay(item.at);
    for (const key of historySources) {
      if (!matchesSource(item, key)) continue;
      const group = groups[key];
      group.count++;
      group.days[day] = (group.days[day] || 0) + 1;
      if (Number.isFinite(item.score)) {
        group.scored++;
        group.sum += item.score;
      }
    }
  }
  return groups;
}
