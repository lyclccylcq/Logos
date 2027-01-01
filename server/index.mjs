import { createApplication } from "./app.mjs";
import { openStore } from "./store.mjs";

const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || "127.0.0.1";
const store = openStore();
if (store.report.changed)
  console.log(
    "Reviewed knowledge imported: " + JSON.stringify(store.report.counts),
  );
const app = createApplication(store, {
  publicOrigin: process.env.PUBLIC_ORIGIN,
  pagesOrigin: process.env.PAGES_ORIGIN,
  appUrl: process.env.LOGOS_APP_URL,
  authRequired: process.env.LOGOS_AUTH_REQUIRED === "1",
});

app.server.on("error", (error) => {
  console.error(
    error.code === "EADDRINUSE"
      ? "端口已被占用，请修改 PORT 后重试。"
      : "服务无法启动，请检查本机权限。",
  );
  process.exitCode = 1;
  shutdown();
});
app.server.listen(port, host, () => {
  console.log(
    "Logos is ready at http://" + host + ":" + app.server.address().port,
  );
});

let stopping;
function shutdown() {
  stopping ??= app.close();
  return stopping;
}
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
