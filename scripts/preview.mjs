// Local sample school. Keep it on a separate host from localhost cookies.
import { spawn } from "node:child_process";
import path from "node:path";
const env = {
  ...process.env,
  ACADEMY_PREVIEW: "true",
  ACADEMY_ID: "local-preview",
  OPEN_ACCESS: "false",
  SEED_DEMO: "true",
  DEMO_MODE: "true",
  SELF_REGISTRATION: "true",
  DATABASE_PATH: path.resolve("data", "preview", "school.db"),
  UPLOAD_DIR: path.resolve("data", "preview", "uploads"),
  NEXT_PUBLIC_SUPABASE_URL: "",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
  PUBLIC_BASE_URL: "http://127.0.0.1:3100",
  ANTHROPIC_API_KEY: "",
  JUDGE0_URL: "",
  JUDGE0_TOKEN: "",
};
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-H", "127.0.0.1", "-p", "3100"], {
  env,
  stdio: "inherit",
});
for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => server.kill(signal));
server.on("exit", (code) => (process.exitCode = code ?? 0));
