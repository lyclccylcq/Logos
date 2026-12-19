import { fail } from "../input.mjs";
import { publicUrl } from "../public-network.mjs";
import { requireUser } from "../request-user.mjs";

const defaultBase = "https://api.openai.com/v1";

function providerUrl(value, multiUser) {
  if (typeof value !== "string") fail("请填写有效的 API Base URL。");
  let url;
  try {
    url = new URL(value);
  } catch {
    fail("请填写有效的 API Base URL。");
  }
  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    fail("API 地址需要使用 HTTP 或 HTTPS，且不能包含密钥或查询参数。");
  if (
    url.protocol === "http:" &&
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  )
    fail("远程 API 地址需要使用 HTTPS。");
  if (multiUser) {
    try {
      publicUrl(value);
    } catch (error) {
      fail(error.message);
    }
  }
  return url;
}

export function modelSettings(personal, accounts, secrets) {
  function load() {
    const db = personal();
    const saved = JSON.parse(
      db.prepare("SELECT content FROM ai_settings WHERE id=1").get()?.content ||
        "{}",
    );
    const user = accounts ? requireUser() : null;
    const owner = !accounts || user.id === "owner";
    const baseUrl =
      saved.baseUrl || (owner && process.env.AI_BASE_URL) || defaultBase;
    const model =
      saved.model || (owner && process.env.AI_MODEL) || "gpt-4.1-mini";
    const environmentKey =
      owner && (!accounts || !saved.disableEnvironmentKey)
        ? process.env.AI_API_KEY || ""
        : "";
    return { db, saved, user, baseUrl, model, environmentKey };
  }

  // Browser responses are an allowlist. Only a model call needs a plaintext key.
  function readConfig() {
    const { user, saved, baseUrl, model, environmentKey } = load();
    const configured = Boolean((user && saved.keyCipher) || environmentKey);
    return {
      baseUrl,
      model,
      configured,
      preview: process.env.LOGOS_PREVIEW === "1",
      ...(user
        ? {
            multiUser: true,
            user: accounts.publicUser(user),
            keyConfigured: configured,
          }
        : {}),
    };
  }

  function aiCredentials() {
    const { user, saved, baseUrl, model, environmentKey } = load();
    const apiKey =
      user && saved.keyCipher
        ? secrets.decrypt(saved.keyCipher, user.id)
        : environmentKey;
    return { baseUrl, model, apiKey, multiUser: Boolean(user) };
  }

  function saveConfig({ baseUrl, model, apiKey, clearKey = false }) {
    const url = providerUrl(baseUrl, Boolean(accounts));
    if (typeof model !== "string" || !model.trim() || model.length > 200)
      fail("请填写有效的模型名称。");
    const current = load();
    const { user, saved, db } = current;
    const next = {
      baseUrl: baseUrl.trim().replace(/\/+$/, ""),
      model: model.trim(),
    };
    if (user) {
      if (
        typeof clearKey !== "boolean" ||
        (apiKey !== undefined &&
          (typeof apiKey !== "string" ||
            apiKey.length > 2000 ||
            /[\r\n]/.test(apiKey)))
      )
        fail("API Key 格式无效。");
      const replacement = apiKey?.trim();
      const changedProvider = new URL(current.baseUrl).origin !== url.origin;
      if (saved.keyCipher && !replacement && !clearKey && changedProvider)
        fail("更换服务提供商时，请重新填写 API Key。");
      next.keyCipher = clearKey
        ? null
        : replacement
          ? secrets.encrypt(replacement, user.id)
          : saved.keyCipher || null;
      next.disableEnvironmentKey =
        clearKey ||
        saved.disableEnvironmentKey ||
        (user.id === "owner" && changedProvider);
    }
    db.prepare(
      "INSERT INTO ai_settings (id, content) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET content = excluded.content",
    ).run(JSON.stringify(next));
    return readConfig();
  }

  return { readConfig, saveConfig, aiCredentials };
}
