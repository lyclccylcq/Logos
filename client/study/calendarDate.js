export function calendarDate(day, weekday = false) {
  return new Date(day).toLocaleDateString("zh-CN", {
    timeZone: "UTC",
    month: "long",
    day: "numeric",
    ...(weekday ? { weekday: "long" } : {}),
  });
}
