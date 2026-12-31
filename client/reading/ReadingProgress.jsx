import { useState } from "react";
import { navigate, useWorkspace } from "../context.jsx";
import { Button } from "../ui.jsx";
import NoteEditor from "../NoteEditor.jsx";

export default function ReadingProgress({
  id,
  daily,
  interview,
  next,
  go,
  completed,
  busy,
  saveProgress,
  chooseDirection = false,
}) {
  const { notify, confirmNoteLeave } = useWorkspace();
  const [dirty, setDirty] = useState(false);
  const inPlan = Boolean(daily?.unread.length);
  const ahead = inPlan && !daily.queue.length;
  const canContinue = inPlan || chooseDirection || Boolean(next);
  const plannedNext =
    inPlan && (ahead || completed || daily.queue.length > 1)
      ? daily.unread.find((item) => item.id !== id)
      : null;

  async function finish() {
    let nextId = plannedNext?.id;
    if (!completed) {
      const saved = await saveProgress(true, { study: inPlan, ahead });
      // A note can become dirty while the request is in flight.
      if (!saved || confirmNoteLeave?.current) return;
      nextId = saved.nextId;
    }
    if (!inPlan) {
      if (chooseDirection) navigate("plan");
      else if (next) go(next);
    } else if (nextId) {
      navigate("library/" + nextId + "?study=1");
    } else {
      notify(ahead ? "本期计划已完成" : "今日阅读任务已完成");
      navigate("home");
    }
  }

  function label() {
    if (inPlan) {
      if (completed) return "继续学习";
      return plannedNext ? "完成并继续计划" : "完成并返回首页";
    }
    if (chooseDirection)
      return completed ? "选择学习方向" : "读完并选择学习方向";
    if (!next) return interview ? "标记本题已读" : "标记本节已读";
    return (
      (completed ? "进入" : "读完并进入") + (interview ? "下一题" : "下一节")
    );
  }

  return (
    <>
      {plannedNext && plannedNext.id !== next?.id && (
        <p className="reading-planned-next">计划下一节 · {plannedNext.title}</p>
      )}
      <div className="reading-end">
        {(!completed || canContinue) && (
          <Button
            icon={completed ? "chevron" : "check"}
            variant="primary"
            disabled={busy || (dirty && canContinue)}
            onClick={finish}
          >
            {label()}
          </Button>
        )}
        {(completed || (dirty && canContinue)) && (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => saveProgress(!completed)}
          >
            {completed ? "已读完 · 点击取消" : "仅标记已读"}
          </Button>
        )}
        <span>
          {dirty && canContinue ? "请先保存笔记再继续" : "阅读状态保存在服务器"}
        </span>
      </div>
      <NoteEditor id={id} onDirty={setDirty} />
    </>
  );
}
