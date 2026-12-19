import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useWorkspace } from "../context.jsx";
import { Button, ErrorNotice } from "../ui.jsx";

export default function NoteEditor({ id, onDirty }) {
  const { notify } = useWorkspace();
  const [attempt, setAttempt] = useState(0);
  const [conflict, setConflict] = useState(null);
  const [saved, setSaved] = useState(null),
    [text, setText] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setSaved(null);
    setText("");
    setError("");
    setConflict(null);
    api("library/note?id=" + encodeURIComponent(id), undefined, { signal })
      .then((note) => {
        if (!signal.aborted) {
          setSaved(note);
          setText(note.content);
        }
      })
      .catch((e) => {
        if (!signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [id, attempt]);
  const dirty = Boolean(conflict || (saved && saved.content !== text));
  useEffect(() => {
    onDirty(dirty);
  }, [dirty, onDirty]);
  async function save(version) {
    setBusy(true);
    setError("");
    try {
      const note = await api("library/note", {
        id,
        content: text,
        version,
      });
      setSaved(note);
      setConflict(null);
      notify("笔记已保存到服务器");
    } catch (e) {
      if (e.status === 409 && e.data?.note) setConflict(e.data.note);
      else setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="reading-personal-notes">
      <h2>我的笔记</h2>
      <p>原文与个人理解分别保留。</p>
      <ErrorNotice
        message={error}
        retry={!saved ? () => setAttempt((n) => n + 1) : undefined}
      />
      <textarea
        aria-label="本节个人笔记"
        placeholder="记录自己的理解、疑问和补充例子…"
        value={text}
        disabled={!saved}
        onChange={(e) => setText(e.target.value)}
      />
      {conflict && (
        <div className="draft-problem" role="alert">
          <p>
            这节笔记已在其他页面修改。上方保留了你的编辑，请对照下方的服务器版本。
          </p>
          <textarea
            aria-label="服务器上的笔记"
            readOnly
            value={conflict.content}
          />
          <div>
            <Button
              disabled={busy}
              onClick={() => {
                setSaved(conflict);
                setText(conflict.content);
                setConflict(null);
                setError("");
              }}
            >
              采用服务器版本
            </Button>
            <Button disabled={busy} onClick={() => save(conflict.version)}>
              用上方内容覆盖服务器版本
            </Button>
          </div>
        </div>
      )}
      <div>
        <small>
          {dirty
            ? "有未保存的修改"
            : saved?.updatedAt
              ? "已保存 · " + new Date(saved.updatedAt).toLocaleString()
              : "保存后可在其他设备继续阅读"}
        </small>
        <Button
          variant="primary"
          disabled={
            !saved || busy || conflict !== null || saved.content === text
          }
          onClick={() => save(saved.version)}
        >
          {busy ? "保存中…" : "保存笔记"}
        </Button>
      </div>
    </section>
  );
}
