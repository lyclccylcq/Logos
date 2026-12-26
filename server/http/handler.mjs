import { readFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { InputError, requireValue } from "../input.mjs";
import { sendError } from "./response.mjs";

const types = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".html": "text/html",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
};

async function serveFile(request, response, path) {
  requireValue(
    request.method === "GET" || request.method === "HEAD",
    "不支持的请求方法。",
    405,
  );
  const asset =
    ["/app.js", "/app.css", "/mark.svg"].includes(path) ||
    /^\/assets\/[a-zA-Z0-9_.-]+\.(?:woff2?|ttf|js)$/.test(path);
  const file = asset ? path.slice(1) : extname(path) ? null : "index.html";
  requireValue(file, "未找到文件。", 404);
  const contents = await readFile(resolve("dist", file)).catch(() => {
    throw new InputError("应用尚未构建，请运行 npm run build。", 503);
  });
  const mime = types[extname(file)];
  response.writeHead(200, {
    "Content-Type": mime + (mime.startsWith("font/") ? "" : "; charset=utf-8"),
    "Cache-Control": file === "index.html" ? "no-store" : "no-cache",
  });
  response.end(request.method === "HEAD" ? undefined : contents);
}

export function requestHandler(dispatch, { publicOrigin, pagesOrigin } = {}) {
  const site = publicOrigin && new URL(publicOrigin);
  if (
    site &&
    (!["http:", "https:"].includes(site.protocol) ||
      site.username ||
      site.password ||
      site.pathname !== "/" ||
      site.search ||
      site.hash)
  )
    throw new Error(
      "PUBLIC_ORIGIN 需要填写不包含路径和凭证的 HTTP 或 HTTPS 访问地址。",
    );
  if (pagesOrigin) {
    const pages = new URL(pagesOrigin);
    if (pages.protocol !== "https:" || pages.origin !== pagesOrigin)
      throw new Error("PAGES_ORIGIN 需要填写不包含路径的 HTTPS 来源地址。");
  }

  return async (request, response) => {
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Referrer-Policy", "same-origin");
    response.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'self'",
    );
    try {
      const { host, origin } = request.headers;
      const local = ["127.0.0.1", "localhost"].some(
        (name) => host === name + ":" + request.socket.localPort,
      );
      requireValue(
        host && (local || host === site?.host),
        "请求的访问地址未配置。",
        403,
      );
      const url = new URL(request.url, "http://" + host);
      const api = url.pathname.startsWith("/api/");
      if (origin)
        requireValue(
          (local && origin === "http://" + host) ||
            (site && host === site.host && origin === site.origin) ||
            (api && origin === pagesOrigin),
          "请求来源不匹配。",
          403,
        );
      if (api) await dispatch(request, response, url);
      else await serveFile(request, response, url.pathname);
    } catch (error) {
      sendError(response, error);
    }
  };
}
