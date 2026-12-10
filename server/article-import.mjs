import { Readability } from "@mozilla/readability";
import { parseHTML } from "linkedom";
import Turndown from "turndown";
import gfmPlugin from "turndown-plugin-gfm";
import { unified } from "unified";
import parse from "remark-parse";
import { fetchDocument, publicUrl, publicFetch } from "./public-network.mjs";
import { hash } from "./community-library.mjs";

export function articleBody({ text, contentType, url }) {
  if (
    text.length > 400_000 ||
    (text.match(/<[a-z][^>]*>/gi) || []).length > 20000
  )
    throw new Error("原文超过单次处理上限，未截断入库。");
  let markdown,
    title,
    extraction = "markdown";
  if (
    (/\.md(?:$|\?)/i.test(url) && !/^\s*(?:<!doctype|<html)/i.test(text)) ||
    (/text\/(?:plain|markdown)/i.test(contentType) && !/^\s*</.test(text))
  ) {
    markdown = text;
    title =
      text.match(/^#\s+(.+)$/m)?.[1] || new URL(url).pathname.split("/").at(-1);
  } else if (/html/i.test(contentType)) {
    const { document } = parseHTML(text);
    const pageTitle = document.querySelector("title")?.textContent || "";
    const explicit = document.querySelector(
      "article, #js_content, #content_views, .article-main, main",
    );
    if (
      /^(?:captcha verification|access denied|access verification|security verification|verify.*human|访问验证|安全验证|环境异常)(?:\s|$)/i.test(
        pageTitle.trim(),
      ) ||
      (!explicit &&
        (/(?:sign in|登录)/i.test(pageTitle) ||
          document.querySelector(
            "#captcha, #baxia-dialog-content, form[action*='login']",
          )))
    )
      throw new Error("原站要求验证或登录，当前未取得正文。");
    let container;
    if (explicit) {
      container = explicit.cloneNode(true);
      extraction = "article-element";
    } else {
      const article = new Readability(document.cloneNode(true), {
        charThreshold: 200,
      }).parse();
      if (!article?.content) throw new Error("未找到可核对的文章正文。");
      container = parseHTML("<html><body>" + article.content + "</body></html>")
        .document.body;
      extraction = "reader-view";
    }
    container
      .querySelectorAll("script,style,nav,form,button,iframe,noscript")
      .forEach((n) => n.remove());
    for (const node of container.querySelectorAll("img")) {
      const src = node.getAttribute("data-src") || node.getAttribute("src");
      if (src) {
        try {
          node.setAttribute("src", new URL(src, url).href);
        } catch {}
      }
    }
    for (const node of container.querySelectorAll("a[href]")) {
      const href = node.getAttribute("href");
      if (href && !href.startsWith("#")) {
        try {
          node.setAttribute("href", new URL(href, url).href);
        } catch {}
      }
    }
    const converter = new Turndown({
      headingStyle: "atx",
      codeBlockStyle: "fenced",
      bulletListMarker: "-",
    });
    converter.use(gfmPlugin.gfm);
    converter.addRule("complete-tables", {
      filter: "table",
      replacement(_content, node) {
        const rows = [...node.querySelectorAll("tr")]
          .map((row) =>
            [...row.children]
              .filter((cell) => ["TH", "TD"].includes(cell.nodeName))
              .map((cell) =>
                converter
                  .turndown(cell)
                  .trim()
                  .replaceAll("|", "\\|")
                  .replaceAll("\n", "<br>"),
              ),
          )
          .filter((row) => row.length);
        if (!rows.length) return "";
        const width = Math.max(...rows.map((row) => row.length));
        if (!node.querySelector("th")) rows.unshift(Array(width).fill(""));
        const lines = rows.map(
          (row) =>
            "| " +
            [...row, ...Array(width - row.length).fill("")].join(" | ") +
            " |",
        );
        lines.splice(1, 0, "| " + Array(width).fill("---").join(" | ") + " |");
        return "\n\n" + lines.join("\n") + "\n\n";
      },
    });
    converter.addRule("source-math", {
      filter: (node) =>
        node.nodeName === "MATH" ||
        node.getAttribute?.("class")?.split(" ").includes("katex"),
      replacement(content, node) {
        const tex = node.querySelector(
          "annotation[encoding='application/x-tex']",
        )?.textContent;
        return tex ? "$" + tex + "$" : content;
      },
    });
    converter.addRule("complete-code", {
      filter: "pre",
      replacement(_content, node) {
        const value = node.textContent.replace(/^\n|\n$/g, "");
        const fence = String.fromCharCode(96).repeat(
          Math.max(
            3,
            ...[
              ...value.matchAll(new RegExp(String.fromCharCode(96) + "+", "g")),
            ].map((m) => m[0].length + 1),
          ),
        );
        const language =
          node
            .querySelector("code")
            ?.getAttribute("class")
            ?.match(/language-([\w-]+)/)?.[1] || "";
        return "\n\n" + fence + language + "\n" + value + "\n" + fence + "\n\n";
      },
    });
    markdown = converter.turndown(container).trim() + "\n";
    title =
      explicit?.querySelector("h1")?.textContent ||
      pageTitle ||
      document.querySelector("h1")?.textContent ||
      "技术资料";
  } else
    throw new Error(
      "暂支持网页文章和 Markdown；PDF、视频或其他文件需要先提供可读正文链接。",
    );
  if (markdown.trim().length < 200)
    throw new Error("取得的正文过短或只有目录，未作为完整文章导入。");
  if (
    /环境异常|完成验证后|访问验证|Security Verification/.test(
      markdown.slice(0, 350),
    )
  )
    throw new Error("原站返回验证页面，未作为正文导入。");
  return {
    markdown,
    title: title.trim().slice(0, 300),
    extraction,
    rawSha256: hash(text),
    bodySha256: hash(markdown),
  };
}

export function splitArticle(markdown) {
  const tree = unified().use(parse).parse(markdown);
  let headings = tree.children.filter(
    (n) => n.type === "heading" && n.depth <= 3,
  );
  if (headings.length) {
    const level = Math.min(...headings.map((n) => n.depth));
    if (
      level === 1 &&
      headings.filter((n) => n.depth === 1).length === 1 &&
      headings.some((n) => n.depth === 2)
    )
      headings = headings.filter((n) => n.depth === 2);
    else headings = headings.filter((n) => n.depth === level);
  }
  const nodeText = (n) => n.value || (n.children || []).map(nodeText).join("");
  const pieces = headings.length
    ? headings.map((n, i) => {
        const start = i === 0 ? 0 : n.position.start.offset;
        const end = headings[i + 1]?.position.start.offset ?? markdown.length;
        return {
          title: nodeText(n),
          start,
          end,
          markdown: markdown.slice(start, end),
        };
      })
    : [{ title: "完整正文", start: 0, end: markdown.length, markdown }];
  if (pieces.map((p) => p.markdown).join("") !== markdown)
    throw new Error("章节拆分未保留完整正文。");
  return pieces;
}

export async function discoverSources(input, fetcher = fetchDocument) {
  const url = publicUrl(input);
  url.hash = "";
  if (url.hostname !== "github.com")
    return [{ url: url.href, fetchUrl: url.href, title: url.href }];
  const path = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  if (path.length < 2)
    throw new Error("请提供 GitHub 仓库、目录或 Markdown 文件地址。");
  const [owner, repositoryName] = path;
  const repo = repositoryName.replace(/\.git$/, "");
  if (!/^[\w.-]+$/.test(owner) || !/^[\w.-]+$/.test(repo))
    throw new Error("GitHub 地址无效。");
  const repository = owner + "/" + repo;
  const metadata = JSON.parse(
    (await fetcher("https://api.github.com/repos/" + repository)).text,
  );
  const ref =
    path[2] === "tree" || path[2] === "blob"
      ? path[3]
      : metadata.default_branch;
  if (!ref) throw new Error("无法确定仓库版本。");
  const commit = JSON.parse(
    (
      await fetcher(
        "https://api.github.com/repos/" +
          repository +
          "/commits/" +
          encodeURIComponent(ref),
      )
    ).text,
  ).sha;
  if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error("无法固定原仓库提交。");
  const prefix = path.slice(4).join("/");
  let files;
  if (path[2] === "blob") {
    if (!prefix.endsWith(".md"))
      throw new Error("目前 GitHub 文件采集仅支持 Markdown。");
    files = [{ path: prefix }];
  } else {
    const tree = JSON.parse(
      (
        await fetcher(
          "https://api.github.com/repos/" +
            repository +
            "/git/trees/" +
            commit +
            "?recursive=1",
        )
      ).text,
    );
    if (tree.truncated)
      throw new Error("仓库文件树不完整，请改用较小目录，未按截断清单导入。");
    files = tree.tree.filter(
      (f) =>
        f.type === "blob" &&
        /\.md$/i.test(f.path) &&
        (!prefix || f.path.startsWith(prefix + "/")),
    );
    if (!files.length) throw new Error("此目录未找到 Markdown 正文。");
    if (files.length > 100)
      throw new Error(
        "目录包含 " +
          files.length +
          " 篇 Markdown，超过单次 100 篇上限，请分目录提交。",
      );
  }
  return files
    .sort((a, b) => a.path.localeCompare(b.path))
    .map((file) => ({
      title: file.path,
      repository,
      commit,
      path: file.path,
      gitBlob: file.sha || "",
      url:
        "https://github.com/" +
        repository +
        "/blob/" +
        commit +
        "/" +
        file.path.split("/").map(encodeURIComponent).join("/"),
      fetchUrl:
        "https://raw.githubusercontent.com/" +
        repository +
        "/" +
        commit +
        "/" +
        file.path.split("/").map(encodeURIComponent).join("/"),
    }));
}

export async function archiveArticleImages(
  markdown,
  source,
  signal,
  fetcher = publicFetch,
) {
  const tree = unified().use(parse).parse(markdown),
    urls = new Set(),
    missing = new Set(),
    definitions = new Map();
  const addUrl = (value) => {
    try {
      const url = new URL(value, source.fetchUrl || source.url);
      try {
        urls.add(publicUrl(url).href);
      } catch {
        missing.add(url.href);
      }
    } catch {
      missing.add(value);
    }
  };
  for (const node of tree.children)
    if (node.type === "definition") definitions.set(node.identifier, node.url);
  const visit = (node) => {
    if (node.type === "image") addUrl(node.url);
    if (node.type === "imageReference") {
      const url = definitions.get(node.identifier);
      if (url) addUrl(url);
    }
    if (node.type === "html") {
      const { document } = parseHTML(
        "<html><body>" + node.value + "</body></html>",
      );
      for (const img of document.querySelectorAll("img[src]"))
        addUrl(img.getAttribute("src"));
    }
    for (const c of node.children || []) visit(c);
  };
  visit(tree);
  const assets = [];
  let total = 0,
    attempted = 0;
  const stop = AbortSignal.any([
    ...(signal ? [signal] : []),
    AbortSignal.timeout(45000),
  ]);
  for (const url of urls) {
    if (stop.aborted || attempted++ >= 40 || total >= 24_000_000) {
      missing.add(url);
      continue;
    }
    try {
      const response = await fetcher(url, {
        maxBytes: 8_000_000,
        timeout: 10000,
        signal: stop,
      });
      if (!response.ok) {
        await response.body?.cancel();
        throw new Error();
      }
      const content = Buffer.from(await response.arrayBuffer());
      const mime = content
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
        ? "image/png"
        : content[0] === 255 && content[1] === 216 && content[2] === 255
          ? "image/jpeg"
          : /^GIF8[79]a/.test(content.subarray(0, 6).toString())
            ? "image/gif"
            : content.subarray(0, 4).toString() === "RIFF" &&
                content.subarray(8, 12).toString() === "WEBP"
              ? "image/webp"
              : "";
      if (!mime || total + content.length > 24_000_000) throw new Error();
      assets.push({ url, mime, content });
      total += content.length;
    } catch {
      missing.add(url);
    }
  }
  return { assets, missing: [...missing] };
}
