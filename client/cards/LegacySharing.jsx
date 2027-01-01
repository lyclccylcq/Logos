import { useState } from "react";
import { useWorkspace } from "../context.jsx";
import { Button, Modal } from "../ui.jsx";

export function LegacySharing() {
  const { state, action, notify } = useWorkspace();
  const [selected, setSelected] = useState(null),
    [busy, setBusy] = useState(false);
  const labels = {
    domains: "领域",
    topics: "主题",
    points: "知识点",
    questions: "面试题",
  };
  if (!state.privateCards?.length) return null;
  async function publish() {
    setBusy(true);
    try {
      await action({
        type: "card-publish",
        id: selected.id,
        version: selected.version,
      });
      setSelected(null);
      notify("已发布到小组，学习记录仍保存在当前账号");
    } catch {
      setSelected(null);
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="panel legacy-sharing">
      <summary>旧版个人补充 · {state.privateCards.length} 项尚未共享</summary>
      <p>
        可依次发布领域、主题、知识点和面试题。每项由你确认后才会进入小组资料库。
      </p>
      {state.privateCards.map((card) => (
        <div key={card.id} className="account-list-row">
          <span>
            {labels[card.kind]} · {card.title}
          </span>
          <Button
            onClick={() => setSelected({ ...card, version: state.revision })}
          >
            共享
          </Button>
        </div>
      ))}
      {selected && (
        <Modal title="共享给受邀小组？" onClose={() => setSelected(null)}>
          <div className="modal-body form-stack">
            <strong>{selected.title}</strong>
            <p>
              成员将看到这一项的完整知识内容。笔记、回答和进度仍保存在当前账号。
            </p>
            <div className="study-actions">
              <Button variant="primary" busy={busy} onClick={publish}>
                确认共享
              </Button>
              <Button disabled={busy} onClick={() => setSelected(null)}>
                取消
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </details>
  );
}
