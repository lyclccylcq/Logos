import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import https from "node:https";
import http from "node:http";
import { Readable, Transform } from "node:stream";
import { createGunzip, createInflate, createBrotliDecompress } from "node:zlib";

export function publicAddress(address) {
  if (isIP(address) === 4) {
    const [a, b, c] = address.split(".").map(Number);
    return !(
      a === 0 ||
      a === 10 ||
      a === 127 ||
      a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99))) ||
      (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
      (a === 203 && b === 0 && c === 113)
    );
  }
  if (isIP(address) === 6) {
    const value = address.toLowerCase();
    return (
      /^[23][0-9a-f]{3}:/.test(value) &&
      !/^2001:(?:0{1,4}:|:|db8:)/.test(value) &&
      !value.startsWith("2002:")
    );
  }
  return false;
}
export function publicUrl(value) {
  const url = new URL(value);
  const testOrigin =
    process.env.NODE_ENV === "test" && process.env.LOGOS_TEST_NETWORK_ORIGIN;
  if (testOrigin && url.origin === testOrigin && !url.username && !url.password)
    return url;
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.hostname === "localhost" ||
    url.hostname.endsWith(".localhost")
  )
    throw new Error("仅支持不含登录凭据的公网 HTTPS 地址。");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host) && !publicAddress(host))
    throw new Error("不能访问本机、内网或保留地址。");
  return url;
}

// The socket uses a prevalidated address; DNS rebinding cannot change it.
export async function publicFetch(value, options = {}, dependencies = {}) {
  const url = publicUrl(value);
  const test =
    process.env.NODE_ENV === "test" &&
    url.origin === process.env.LOGOS_TEST_NETWORK_ORIGIN;
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = await (dependencies.lookup || lookup)(hostname, {
    all: true,
    verbatim: true,
  });
  if (
    !addresses.length ||
    (!test && addresses.some((row) => !publicAddress(row.address)))
  )
    throw new Error("目标地址解析到内网或保留地址，已停止访问。");
  const selected = addresses[0],
    limit = options.maxBytes || 3_000_000;
  const signal = AbortSignal.any([
    ...(options.signal ? [options.signal] : []),
    AbortSignal.timeout(options.timeout || 20000),
  ]);
  return new Promise((resolve, reject) => {
    const request = (url.protocol === "https:" ? https : http).request(
      url,
      {
        method: options.method || "GET",
        headers: {
          "User-Agent": "Logos-Knowledge-Collector/1.0",
          "Accept-Encoding": "identity",
          ...options.headers,
        },
        signal,
        lookup: (_host, opts, callback) =>
          opts.all
            ? callback(null, [selected])
            : callback(null, selected.address, selected.family),
      },
      (response) => {
        if ([204, 205, 304].includes(response.statusCode)) {
          response.resume();
          resolve(
            new Response(null, {
              status: response.statusCode,
              headers: response.headers,
            }),
          );
          return;
        }
        let stream = response;
        const encoding = response.headers["content-encoding"];
        if (["gzip", "deflate", "br"].includes(encoding)) {
          stream = response.pipe(
            encoding === "gzip"
              ? createGunzip()
              : encoding === "br"
                ? createBrotliDecompress()
                : createInflate(),
          );
          response.on("error", (error) => stream.destroy(error));
        }
        let received = 0;
        const budget = new Transform({
          transform(chunk, _encoding, callback) {
            received += chunk.length;
            callback(
              received > limit
                ? new Error("正文超过单次采集大小上限，未截断入库。")
                : null,
              chunk,
            );
          },
        });
        stream.on("error", (error) => budget.destroy(error));
        budget.on("error", () => request.destroy());
        const headers = new Headers();
        for (const [key, value] of Object.entries(response.headers))
          if (value)
            headers.set(key, Array.isArray(value) ? value.join(", ") : value);
        headers.delete("content-encoding");
        headers.delete("content-length");
        resolve(
          new Response(Readable.toWeb(stream.pipe(budget)), {
            status: response.statusCode,
            headers,
          }),
        );
      },
    );
    request.on("error", reject);
    request.end(options.body);
  });
}
export async function fetchDocument(value, options = {}) {
  let url = publicUrl(value);
  for (let n = 0; n < 5; n++) {
    const response = await publicFetch(url, options);
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      await response.body?.cancel();
      if (!location) throw new Error("原站重定向无有效目标。");
      url = publicUrl(new URL(location, url));
      continue;
    }
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(
        "原站暂不可读取（HTTP " + response.status + "），未作为正文导入。",
      );
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    const contentType = response.headers.get("content-type") || "";
    const declared =
      contentType.match(/charset=["']?([\w-]+)/i)?.[1] ||
      bytes
        .subarray(0, 2048)
        .toString("ascii")
        .match(/<meta[^>]*charset=["']?([\w-]+)/i)?.[1] ||
      "utf-8";
    let text;
    try {
      text = new TextDecoder(declared, { fatal: true }).decode(bytes);
    } catch {
      throw new Error("原站编码无法可靠解读，未用乱码入库。");
    }
    return { url: url.href, contentType, text };
  }
  throw new Error("原站重定向过多，已停止访问。");
}
