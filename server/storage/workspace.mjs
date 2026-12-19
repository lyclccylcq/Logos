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

  function mutateWorkspace(change) {
    const db = personal();
    return transaction(db, () => {
      const state = readWorkspace();
      change(state, (id, content) => clearSubmittedDraft(db, id, content));
      state.revision += 1;
      db.prepare("UPDATE workspace SET content=? WHERE id=1").run(
        JSON.stringify(cards ? cards.personal(state) : state),
      );
      return state;
    });
  }

  function mutateAction(body, apply) {
    if (cards?.handles(body))
      return cards.change(body, requireUser(), readWorkspace, apply);
    if (requestUser()?.role === "admin" && !consolePreferences(body))
      fail("管理员只能维护共享卡片和账号设置。", 403);
    return mutateWorkspace((state) => apply(state, body));
  }

  return {
    readWorkspace,
    mutateWorkspace,
    mutateAction,
    readDraft: (id) => drafts.read(personal(), id),
    saveDraft: (id, content, version) =>
      drafts.save(personal(), id, content, version),
  };
}
