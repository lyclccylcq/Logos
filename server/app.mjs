import { createServer } from "node:http";
import { requestHandler } from "./http/handler.mjs";
import { createRouter } from "./http/router.mjs";
import { inFlight } from "./in-flight.mjs";
import { accountRoutes } from "./routes/accounts.mjs";
import { answerRoutes } from "./routes/answers.mjs";
import { libraryRoutes, submissionRoutes } from "./routes/library.mjs";
import { teacherRoutes } from "./routes/teacher.mjs";
import { workspaceRoutes } from "./routes/workspace.mjs";
import { analyzeSource } from "./ai/classification.mjs";
import { readingCatalog } from "./reading-library.mjs";
import { submissionStore } from "./submissions.mjs";

export function createApplication(store, options = {}) {
  const router = createRouter(store, options.authRequired);
  const busy = inFlight();
  accountRoutes(router, store);
  workspaceRoutes(router, store);
  libraryRoutes(router, store);
  teacherRoutes(router, store, busy);
  answerRoutes(router, store, busy);

  const server = createServer(requestHandler(router.dispatch, options));
  const submissions = store.accounts
    ? submissionStore(store.sharedDatabase, readingCatalog, {
        accounts: store.accounts,
        configured: () => store.readConfig().configured,
        analyze: (input, signal) =>
          analyzeSource(store.aiCredentials(), input, signal),
      })
    : null;
  if (submissions) {
    submissionRoutes(router, submissions);
    server.once("listening", () => submissions.start());
  }

  async function close() {
    await new Promise((resolve) => server.close(resolve));
    try {
      await submissions?.close();
    } finally {
      store.close();
    }
  }
  return { server, close };
}
