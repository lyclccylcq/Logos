import { requireValue, textValue } from "../input.mjs";
import { activityByDay, studyCatalog, studyDay } from "../../shared/study.mjs";
import { applyAction } from "../learning/actions.mjs";
import { draftId, publicWorkspace } from "../learning/workspace.mjs";

export function workspaceRoutes({ get, post }, store) {
  const { readWorkspace, library, teacher, accounts } = store;
  get("workspace", "shared", ({ user }) =>
    publicWorkspace(readWorkspace(), user),
  );
  post("action", "shared", ({ body, user }) => {
    const saved = store.mutateAction(body, (state, action) =>
      applyAction(state, action, { library, multiUser: Boolean(accounts) }),
    );
    return publicWorkspace(saved, user);
  });
  get("config", "shared", () => store.readConfig());
  post("config", "shared", ({ body }) => store.saveConfig(body));
  get("draft", "study", ({ query }) =>
    store.readDraft(draftId(Object.fromEntries(query), readWorkspace())),
  );
  post("draft", "study", ({ body }) => {
    const id = draftId(body, readWorkspace(), true);
    const content = textValue(body.content, "草稿", 20_000, true);
    requireValue(
      Number.isSafeInteger(body.version) && body.version >= 0,
      "草稿版本无效。",
    );
    return store.saveDraft(id, content, body.version);
  });
  get("study", "study", () => {
    const state = publicWorkspace(readWorkspace());
    return {
      today: studyDay(),
      ...studyCatalog(library.catalog()),
      activity: activityByDay(library.activity(), state.attempts),
      plan: state.studyPlan || null,
      version: state.planVersion || 0,
    };
  });
  get("export", "study", ({ response }) => {
    response.setHeader(
      "Content-Disposition",
      'attachment; filename="logos-learning-data.json"',
    );
    return {
      exportedAt: Date.now(),
      workspace: publicWorkspace(readWorkspace()),
      readingLibrary: library.export(),
      teacherNotes: teacher.export(),
    };
  });
}
