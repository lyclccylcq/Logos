import { historyPage } from "../learning/summary.mjs";
import {
  historyState,
  readAnswerPage,
  syncAnswerHistory,
} from "./answer-history.mjs";
import { fail } from "../input.mjs";
import { requestUser, requireUser } from "../request-user.mjs";
import { transaction } from "./transaction.mjs";
import { drafts, clearSubmittedDraft } from "./versioned-text.mjs";

function consolePreferences({ type, value }) {
  return (
    type === "preferences" &&
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).every((key) => ["theme", "displayName"].includes(key))
  );
}

export function workspaceStore(personal, cards) {
  function readWorkspace() {
    const row = personal()
      .prepare("SELECT content FROM workspace WHERE id=1")
      .get();
    const state = JSON.parse(row.content);
    return cards ? cards.attach(state, requireUser()) : state;
  }

  function readHistory(request) {
    const db = personal();
    // A legacy writer invalidates the index. Keep serving the original view
    // until the next write or database open has rebuilt it.
    const marker = historyState(db);
    if (!marker) return historyPage(readWorkspace(), request);
    return readAnswerPage(db, marker, cards?.revision() ?? 0, request);
  }

  function mutateWorkspace(change, history = "verify") {
    const db = personal();
    return transaction(db, () => {
      const state = readWorkspace();
      const before = historyState(db);
      change(state, (id, content) => clearSubmittedDraft(db, id, content));
      state.revision += 1;
      const own = cards ? cards.personal(state) : state;
      db.prepare("UPDATE workspace SET content=? WHERE id=1").run(
        JSON.stringify(own),
      );
      syncAnswerHistory(db, own, before, history);
      return state;
    });
  }

  function mutateAction(body, apply) {
    if (cards?.handles(body))
      return cards.change(body, requireUser(), readWorkspace, apply);
    if (requestUser()?.role === "admin" && !consolePreferences(body))
      fail("管理员只能维护共享卡片和账号设置。", 403);
    return mutateWorkspace(
      (state) => apply(state, body),
      body.type === "clear-examples" ? "verify" : "preserve",
    );
  }

  return {
    readWorkspace,
    readHistory,
    mutateWorkspace,
    submitAnswer(attempt, change) {
      return mutateWorkspace((state, clear) => {
        change(state, clear);
        state.attempts.unshift(attempt);
      }, "prepend");
    },
    mutateAction,
    readDraft: (id) => drafts.read(personal(), id),
    saveDraft: (id, content, version) =>
      drafts.save(personal(), id, content, version),
  };
}
