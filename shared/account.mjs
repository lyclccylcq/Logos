export const normalizeUsername = (value) =>
  typeof value === "string" ? value.trim().normalize("NFKC").toLowerCase() : "";

export const validUsername = (name) =>
  name.length <= 32 &&
  /^[a-z\p{Script=Han}][a-z0-9_\p{Script=Han}-]*$/u.test(name);
export const usernameHint =
  "最多 32 个字符，以中文或英文字母开头，可用数字、下划线和短横线。";

export function loginMessage(action, username, challenge) {
  return new TextEncoder().encode(
    JSON.stringify([
      "logos.device.v1",
      action,
      normalizeUsername(username),
      challenge,
    ]),
  );
}

export function inviteUrl(base, code, username) {
  const url = new URL(base);
  const query = new URLSearchParams({ invite: code });
  if (username) query.set("username", username);
  url.hash = "/join?" + query;
  return url.href;
}
