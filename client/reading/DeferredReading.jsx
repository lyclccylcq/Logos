import { lazy, Suspense } from "react";
import { ErrorNotice } from "../ui.jsx";

function defer(load) {
  // An open tab may request a chunk from the previous deployment. Never
  // automatically reload it and lose a note, draft or unfinished submission.
  const Component = lazy(() => load().catch(() => ({ default: UpdateNotice })));
  return function Deferred(props) {
    return (
      <Suspense fallback={<p role="status">正在加载阅读组件…</p>}>
        <Component {...props} />
      </Suspense>
    );
  };
}
function UpdateNotice() {
  return (
    <ErrorNotice
      message="阅读组件加载失败。请先保存编辑内容，联网后重新加载页面。"
      retry={() => window.location.reload()}
    />
  );
}

export const Reader = defer(() =>
  import("./Reader.jsx").then(({ Reader }) => ({ default: Reader })),
);
export const ReadingMarkdown = defer(() => import("./ReadingMarkdown.jsx"));
