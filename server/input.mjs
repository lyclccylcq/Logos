export class InputError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export function requireValue(condition, message, status) {
  if (!condition) throw new InputError(message, status);
}
export function textValue(value, label, max = 10_000, optional = false) {
  requireValue(
    typeof value === "string" &&
      value.length <= max &&
      (optional || value.trim().length > 0),
    label + "内容无效或超出长度限制。",
  );
  return value;
}
export function record(records, id, label = "内容") {
  const item = records.find((entry) => entry.id === id);
  requireValue(item, label + "不存在，请刷新后重试。", 404);
  return item;
}

export function fail(message, status = 400) {
  throw new InputError(message, status);
}
