import { memo, useEffect, useMemo, useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { readingImage } from "../api.js";
import { readingUrl } from "./format.js";
import Diagram from "./Diagram.jsx";
import { navigate, useWorkspace } from "../context.jsx";
import {
  imageUrl,
  readingMarkdown,
  headingSlug,
} from "../../shared/reading-markdown.mjs";

const nodeText = (node) =>
  node.value || (node.children || []).map(nodeText).join("");

function SourceImage({ src, alt, source }) {
  const [image, setImage] = useState("");
  const [failed, setFailed] = useState(false);
  const url = imageUrl(src, source);
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl;
    setImage("");
    setFailed(false);
    if (!url) {
      setFailed(true);
      return;
    }
    readingImage(url, controller.signal)
      .then((blob) => {
        if (!controller.signal.aborted) {
          objectUrl = URL.createObjectURL(blob);
          setImage(objectUrl);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);
  return (
    <span className="reading-figure">
      {image ? (
        <img src={image} alt={alt || "原文示意图"} loading="lazy" />
      ) : (
        <span className="reading-image-placeholder">
          {failed ? "原图暂不可用" : "正在读取原图…"}
          {alt && <small>{alt}</small>}
        </span>
      )}
      {url && !(source?.kind === "javaup" && url.includes("#plantuml-")) && (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="reading-image-source"
        >
          {alt || "示意图"} · 原图来源
        </a>
      )}
    </span>
  );
}
export default function ReadingMarkdown(props) {
  const { notify } = useWorkspace();
  return <MarkdownBody {...props} notify={notify} />;
}

// Opening the teacher or receiving a note should not reparse the entire article.
const MarkdownBody = memo(function MarkdownBody({
  markdown,
  source,
  prefix = "reading",
  catalog,
  notify,
  stops,
}) {
  const text = useMemo(
    () => readingMarkdown(markdown, source),
    [markdown, source],
  );
  const heading =
    (Tag) =>
    ({ node, children, ...props }) => {
      const label = nodeText(node);
      const slug = headingSlug(label);
      // Keep Markdown line numbers intact for the outline, exercises and return links.
      const boundary =
        stops && Tag === "h2"
          ? label === "延伸核对"
            ? stops.length
            : stops.findIndex(([start]) => start === label)
          : -1;
      const previous = boundary > 0 && stops[boundary - 1];
      return (
        <>
          {previous && (
            <details className="lesson-stop">
              <summary>
                <strong>第 {boundary} 段自检</strong>　{previous[2]}
                <span>展开核对</span>
                <span>收起答案</span>
              </summary>
              <p>{previous[3]}</p>
            </details>
          )}
          <Tag
            {...props}
            id={prefix + "-h" + (node.position?.start.line || slug)}
            data-reading-heading={slug}
          >
            {children}
          </Tag>
        </>
      );
    };
  const components = useMemo(
    () => ({
      h1: heading("h2"),
      h2: heading("h2"),
      h3: heading("h3"),
      img: ({ src, alt }) => (
        <SourceImage src={src} alt={alt} source={source} />
      ),
      table: ({ children }) => (
        <div
          className="reading-table-scroll"
          data-journey={
            source?.repository === "android/nowinandroid" || undefined
          }
        >
          <table>
            {source?.repository === "android/nowinandroid" && (
              <caption>左右滑动可查看其余列</caption>
            )}
            {children}
          </table>
        </div>
      ),
      pre: ({ node, children }) => {
        const code = node.children[0];
        if (
          source?.kind === "javaup" &&
          code?.properties?.className?.includes("language-mermaid")
        )
          return <Diagram code={nodeText(code)} />;
        return (
          <div className="reading-code">
            <button
              className="reading-copy-code"
              onClick={() =>
                navigator.clipboard
                  .writeText(
                    node.children
                      .map(
                        (child) =>
                          child.children
                            ?.map((text) => text.value || "")
                            .join("") || "",
                      )
                      .join(""),
                  )
                  .then(() => notify("原代码已复制"))
                  .catch(() => notify("复制失败，请手动选择代码"))
              }
            >
              复制代码
            </button>
            <pre>{children}</pre>
          </div>
        );
      },
      a: ({ href, children }) => {
        if (href?.startsWith("#/library/"))
          return (
            <a
              href={href}
              onClick={(event) => {
                event.preventDefault();
                navigate(href.slice(2));
              }}
            >
              {children}
            </a>
          );
        if (href?.startsWith("#"))
          return (
            <a
              href={href}
              onClick={(event) => {
                event.preventDefault();
                const value = decodeURIComponent(href.slice(1));
                const target = [
                  ...document.querySelectorAll("[data-reading-heading]"),
                ].find((node) => node.dataset.readingHeading === value);
                if (target)
                  target.scrollIntoView({ behavior: "smooth", block: "start" });
                else notify("该位置不在当前章节，可通过“阅读整篇资料”查看。");
              }}
            >
              {children}
            </a>
          );
        let url;
        try {
          url = new URL(
            href,
            source?.kind === "javaup" ? "https://javaup.chat/" : source?.url,
          );
        } catch {
          return <span>{children}</span>;
        }
        if (!["https:", "http:"].includes(url.protocol))
          return <span>{children}</span>;
        if (source?.kind === "javaup" && url.origin === "https://javaup.chat") {
          const entry = catalog.sections.find(
            (s) =>
              s.kind === "javaup" && s.slug === url.pathname.replace(/\/$/, ""),
          );
          if (entry) return <a href={"#/" + readingUrl(entry)}>{children}</a>;
        }
        const internal = catalog?.sources.find(
          (s) => s.url === url.href.split("#")[0],
        );
        return (
          <a
            href={internal ? "#/library/source-" + internal.id : url.href}
            {...(internal
              ? {
                  onClick: (event) => {
                    event.preventDefault();
                    navigate("library/source-" + internal.id);
                  },
                }
              : { target: "_blank", rel: "noopener noreferrer" })}
          >
            {children}
          </a>
        );
      },
    }),
    [prefix, source, catalog?.sources, notify, stops],
  );
  return (
    <div className="reading-markdown">
      <Markdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[
          [
            rehypeKatex,
            {
              trust: false,
              throwOnError: false,
              strict: "ignore",
              maxSize: 20,
              maxExpand: 1000,
            },
          ],
        ]}
        skipHtml
        components={components}
      >
        {text}
      </Markdown>
    </div>
  );
});
