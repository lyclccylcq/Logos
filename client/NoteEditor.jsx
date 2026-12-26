import { useEffect, useRef, useState } from "react";
import { api } from "./api.js";
import { useWorkspace } from "./context.jsx";
import { Button, ErrorNotice, Modal } from "./ui.jsx";
import { useNoteLeave } from "./app/useNoteLeave.js";

function cardNote(state, id) {
  return {
    content: state.notes[id] || "",
    version: state.noteVersions?.[id] || 0,
  };
}

export default function NoteEditor({
  id,
  onDirty,
  card = false,
  hidden,
  reveal,
}) {
  const { state, action, notify } = useWorkspace();
  const [attempt, setAttempt] = useState(0);
  const [saved, setSaved] = useState(null);
  const [edit, setEdit] = useState(null);
  const [conflict, setConflict] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const saving = useRef(null);
  useEffect(() => {
    if (card) return;
    const controller = new AbortController();
    const { signal } = controller;
    setSaved(null);
    setError("");
    setConflict(null);
    api("library/note?id=" + encodeURIComponent(id), undefined, { signal })
      .then((note) => {
        if (!signal.aborted) {
          setSaved(note);
        }
      })
      .catch((e) => {
        if (!signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [id, attempt, card]);

  const snapshot = card ? cardNote(state, id) : null;
  const current =
    snapshot && (!saved || snapshot.version >= saved.version)
      ? snapshot
      : saved;
  // Keep the version the user actually saw, even across focus refreshes.
  const base = edit?.base ?? current;
  const text = edit?.text ?? current?.content ?? "";
  const dirty = Boolean(edit || conflict);
  const decide = useNoteLeave(dirty);
  useEffect(() => {
    onDirty?.(dirty);
  }, [dirty, onDirty]);

  function accept(note) {
    // A conflict may be newer than the last workspace refresh.
    setSaved(note);
    setEdit(null);
    setConflict(null);
    setError("");
  }

  async function write(version) {
    setBusy(true);
    setError("");
    try {
      const note = card
        ? cardNote(await action({ type: "note", id, value: text, version }), id)
        : await api("library/note", { id, content: text, version });
      accept(note);
      notify("笔记已保存到服务器");
      return true;
    } catch (e) {
      if (e.status === 409 && e.data?.note) setConflict(e.data.note);
      else setError(e.message);
      reveal?.();
      return false;
    } finally {
      setBusy(false);
      saving.current = null;
    }
  }
  function save(version) {
    return (saving.current ??= write(version));
  }
  function stay() {
    if (busy) return;
    decide(false);
    reveal?.();
  }
  return (
    <>
      <section
        hidden={hidden}
        className={card ? "notes-editor" : "reading-personal-notes"}
      >
        <h2>{card ? "留下自己的理解" : "我的笔记"}</h2>
        <p>
          {card
            ? "写下关键推导、易错的条件，或者一个让你真正理解的例子。"
            : "原文与个人理解分别保留。"}
        </p>
        <ErrorNotice
          message={error}
          retry={!current ? () => setAttempt((n) => n + 1) : undefined}
        />
        <textarea
          aria-label={card ? "个人笔记" : "本节个人笔记"}
          placeholder={
            card
              ? "从「我原来以为…」开始，也很好。"
              : "记录自己的理解、疑问和补充例子…"
          }
          rows={card ? 16 : undefined}
          maxLength={card ? 30000 : undefined}
          value={text}
          disabled={!current || busy}
          onChange={(e) => {
            const value = e.target.value;
            setEdit(
              value === base.content && !conflict
                ? null
                : { base, text: value },
            );
          }}
        />
        {conflict && (
          <div className="draft-problem" role="alert">
            <p>
              这条笔记已在其他页面修改。上方保留了你的编辑，请对照下方的服务器版本。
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
                  accept(conflict);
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
            {card && text.length + " / 30000 · "}
            {dirty
              ? "有未保存的修改"
              : current?.updatedAt
                ? "已保存 · " + new Date(current.updatedAt).toLocaleString()
                : "保存后可在其他设备继续阅读"}
          </small>
          <Button
            variant="primary"
            disabled={!dirty || busy || Boolean(conflict)}
            onClick={() => save(base.version)}
          >
            {busy ? "保存中…" : "保存笔记"}
          </Button>
        </div>
      </section>
      {decide && (
        <Modal title="笔记还没有保存" onClose={stay}>
          <div className="modal-body">
            <p>
              {conflict
                ? "其他页面已修改这条笔记，请先核对版本。"
                : "要保存本次修改再离开吗？"}
            </p>
            <div className="modal-actions">
              <Button disabled={busy} onClick={stay}>
                继续编辑
              </Button>
              <Button
                disabled={busy}
                onClick={() => {
                  accept(current);
                  decide(true);
                }}
              >
                放弃修改
              </Button>
              <Button
                variant="primary"
                disabled={busy || Boolean(conflict)}
                onClick={async () => decide(await save(base.version))}
              >
                {busy ? "保存中…" : "保存并离开"}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
