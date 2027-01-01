import { spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";
import { createInterface } from "node:readline";

// Keep the real CLI, signal handling and startup migrations in the test.
// The OS assigns a free port to the actual server, without a probe socket.
export async function startTestServer(directory, overrides = {}) {
  const child = spawn(process.execPath, ["server/index.mjs"], {
    env: {
      ...process.env,
      NODE_ENV: "test",
      HOST: "127.0.0.1",
      PORT: "0",
      LOGOS_DB_PATH: join(directory, "test.sqlite"),
      LOGOS_SECRET_FILE: join(directory, "ai-secret.key"),
      LOGOS_READING_BUNDLE: join(directory, "no-private.json"),
      LOGOS_LINKED_BUNDLE: "",
      LOGOS_ANDROID_IMAGES: "",
      LOGOS_HANDBOOK_BUNDLE: "",
      LOGOS_MULTI_USER: "0",
      LOGOS_AUTH_REQUIRED: "0",
      LOGOS_TEST_NETWORK_ORIGIN: "",
      PUBLIC_ORIGIN: "",
      LOGOS_APP_URL: "",
      PAGES_ORIGIN: "",
      AI_API_KEY: "",
      AI_MODEL: "fixture",
      AI_BASE_URL: "https://fixture.invalid/v1",
      ...overrides,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let stderr = "";
  child.stderr.on("data", (chunk) => (stderr += chunk));
  async function stop() {
    if (child.exitCode !== null || child.signalCode !== null) return;
    const exited = once(child, "exit");
    child.kill("SIGTERM");
    await exited;
  }

  const timeout = AbortSignal.timeout(60_000);
  const lines = createInterface({ input: child.stdout, signal: timeout });
  try {
    for await (const line of lines) {
      const match = line.match(
        /^Logos is ready at (http:\/\/127\.0\.0\.1:\d+)$/,
      );
      if (!match) continue;
      const base = match[1];
      const response = await fetch(base + "/api/health", { signal: timeout });
      if (!response.ok || (await response.json()).status !== "ok")
        throw new Error("Test server failed its health check");
      return { base, stop };
    }
    throw new Error(
      (timeout.aborted ? "Startup timed out" : "Server exited") + "\n" + stderr,
    );
  } catch (error) {
    await stop();
    throw error;
  } finally {
    lines.close();
  }
}
