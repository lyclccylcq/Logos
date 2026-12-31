import { requireValue, textValue } from "../input.mjs";
import { activityByDay, studyCatalog, studyDay } from "../../shared/study.mjs";
import { historyRequest, workspaceResponse } from "../learning/summary.mjs";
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
    store.readHistory(historyRequest(query)),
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
  const configured = (settings) =>
    library.javaUpPrimary ? { ...settings, javaUpPrimary: true } : settings;
  get("config", "shared", () => configured(store.readConfig()));
  post("config", "shared", ({ body }) => configured(store.saveConfig(body)));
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
    const catalog = library.catalog();
    const study = studyCatalog(catalog);
    const activity = activityByDay(library.activity(), state.attempts);
    let history;
    if (study.javaUpPrimary) {
      const logged = new Set(Object.values(activity).flatMap((day) => day.ids));
      for (const item of [...study.lessons, ...study.questions])
        logged.delete(item.id);
      history = [...catalog.foundations, ...catalog.sections]
        .filter((r) => logged.has(r.id))
        .map(({ id, title, track }) => ({ id, title, track }));
    }
    return {
      today: studyDay(),
      ...study,
      activity,
      history,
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
