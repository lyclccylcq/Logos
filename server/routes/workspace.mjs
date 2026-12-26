import { requireValue, textValue } from "../input.mjs";
import { activityByDay, studyCatalog, studyDay } from "../../shared/study.mjs";
import {
  historyPage,
  historyRequest,
  workspaceResponse,
} from "../learning/summary.mjs";
import { applyAction } from "../learning/actions.mjs";
import { draftId, publicWorkspace } from "../learning/workspace.mjs";

export function workspaceRoutes({ get, post }, store) {
  const { readWorkspace, library, teacher, accounts } = store;
  get("workspace", "shared", ({ user, query }) =>
    workspaceResponse(
      readWorkspace(),
      user,
      query?.get("mode"),
      query?.get("since"),
    ),
  );
  get("history", "study", ({ query }) =>
    historyPage(readWorkspace(), historyRequest(query)),
  );
  post("view", "study", ({ body }) => {
    const saved = store.mutateAction(
      { type: "view", id: body.id },
      applyAction,
    );
    return { revision: saved.revision, view: saved.views[0] };
  });
  post("action", "shared", ({ body, user, query }) => {
    const saved = store.mutateAction(body, (state, action) =>
      applyAction(state, action, { library, multiUser: Boolean(accounts) }),
    );
    return workspaceResponse(saved, user, query?.get("mode"));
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
