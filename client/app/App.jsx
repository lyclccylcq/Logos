import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WorkspaceContext, useWorkspace } from "../context.jsx";
import { AccountDialog } from "../account/AccountMenu.jsx";
import { indexWorkspace, learningStats } from "../../shared/learning.mjs";
import { Icon, ErrorNotice, Modal } from "../ui.jsx";
import { Feedback } from "../answers/Feedback.jsx";
import Teacher from "../teacher/Teacher.jsx";
import { useTeacherReview } from "../teacher/useTeacherReview.js";
import Shell from "./Shell.jsx";
import { Page, useRoute } from "./pages.jsx";
import { useWorkspaceState } from "./useWorkspaceState.js";

export default function App({ onLogout, onSwitch, confirmNoteLeave }) {
  const [reading, setReading] = useState(null);
  const [toast, setToast] = useState("");
  const notify = useCallback((message) => setToast(message), []);
  const [config, setConfig] = useState(null);
  const admin = config?.user?.role === "admin";
  const router = useRoute(admin, Boolean(config));
  const { state, setWorkspace, action, error, retry, refresh } =
    useWorkspaceState(notify, router.requested, config, setConfig);
  const [accountDialog, openAccountDialog] = useState("");
  const flushDraft = useRef(null);
  const catalogCache = useRef(null);
  // One account, one mounted tab. Never send scratch answers to an API or
  // keep them across reloads. Following a lesson link should preserve work.
  const practiceDrafts = useMemo(
    () => new Map(),
    [config?.user?.id, config?.user?.username, config?.user?.role],
  );

  const [assessment, setAssessment] = useState(null);

  const stats = useMemo(() => {
    if (!state || admin) return null;
    if (!state.summary) return learningStats(state);
    return {
      ...state.summary,
      index: indexWorkspace(state),
      points: new Map(state.summary.stages),
    };
  }, [state, admin]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(""), 4200);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  if (!state || !config)
    return (
      <div className="boot-screen">
        <img src="./mark.svg" alt="" width="44" height="44" />
        <h1>Logos</h1>
        {error ? (
          <ErrorNotice message={error} retry={retry} />
        ) : (
          <>
            <span className="spinner" />
            <p>正在打开工作台…</p>
          </>
        )}
      </div>
    );
  const value = {
    state,
    stats,
    config,
    setConfig,
    setWorkspace,
    refresh,
    action,
    notify,
    onLogout,
    confirmNoteLeave,
    openAccountDialog(dialog) {
      const open = () => openAccountDialog(dialog);
      if (confirmNoteLeave?.current) confirmNoteLeave.current.ask(open);
      else open();
    },
    flushDraft,
    catalogCache,
    practiceDrafts,
    showAssessment: setAssessment,
    setReading,
  };

  return (
    <WorkspaceContext.Provider value={value}>
      <Workspace admin={admin} reading={reading} router={router} />
      {toast && (
        <div className="toast" role="status">
          <Icon name="check" size={17} />
          {toast}
          <button
            className="icon-button"
            aria-label="关闭提示"
            onClick={() => setToast("")}
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      )}
      {accountDialog && (
        <AccountDialog
          action={accountDialog}
          onSwitch={onSwitch}
          onClose={() => openAccountDialog("")}
        />
      )}
      {assessment && (
        <Modal title="回答与评估详情" onClose={() => setAssessment(null)} wide>
          <div className="modal-body assessment-modal">
            <h3>{assessment.text}</h3>
            <Feedback attempt={assessment} />
          </div>
        </Modal>
      )}
    </WorkspaceContext.Provider>
  );
}

function Workspace({ admin, reading, router }) {
  const { state, notify } = useWorkspace();
  const { route, navigation, home } = router;
  const review = useTeacherReview(notify);
  const [teacherOpen, setTeacherOpen] = useState(false);
  const isDetail = ["library", "bank"].includes(route.page) && route.id;
  const activeInterview =
    !admin &&
    route.page === "interview" &&
    state.sessions.some(
      (item) => item.id === route.id && item.status === "active",
    );
  const showTeacher =
    !admin &&
    !activeInterview &&
    !["teacher", "settings", "ai", "contributions"].includes(route.page);
  const docked =
    teacherOpen &&
    showTeacher &&
    (isDetail || (route.page === "practice" && route.id));

  return (
    <>
      <Shell
        admin={admin}
        route={route}
        navigation={navigation}
        home={home}
        docked={docked}
        activeInterview={activeInterview}
      >
        <Page admin={admin} route={route} review={review} />
      </Shell>
      {!admin && (
        <Teacher
          route={route}
          reading={reading}
          available={showTeacher}
          open={teacherOpen}
          setOpen={setTeacherOpen}
          docked={docked}
          review={review}
        />
      )}
    </>
  );
}
