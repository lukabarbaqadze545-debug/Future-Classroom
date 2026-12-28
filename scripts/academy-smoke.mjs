// Uses an isolated database and the production runtime. Run after npm run build.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "@playwright/test";
import Database from "better-sqlite3";
import path from "node:path";
const root = fs.mkdtempSync(path.resolve(".smoke-"));
const port = Number(process.env.ACADEMY_TEST_PORT || 3381);
const baseURL = "http://127.0.0.1:" + port;
const env = {
  ...process.env,
  ACADEMY_ID: randomBytes(10).toString("hex"),
  DATABASE_PATH: path.join(root, "school.db"),
  UPLOAD_DIR: path.join(root, "uploads"),
  NODE_ENV: "production",
  DEFAULT_LANGUAGE: "ka",
  ACADEMY_WARMUP: "true",
  ACADEMY_PREVIEW: "false",
  DEMO_MODE: "true",
  SEED_DEMO: "true",
  OPEN_ACCESS: "true",
  ANTHROPIC_API_KEY: "",
  NEXT_PUBLIC_SUPABASE_URL: "",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
};
const server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
  env,
  stdio: "inherit",
});
let browser;
try {
  for (let i = 0; i < 150 && !fs.existsSync(env.DATABASE_PATH); i++) await delay(200);
  assert.ok(fs.existsSync(env.DATABASE_PATH), "Database was not warmed at startup");
  const db = new Database(env.DATABASE_PATH);
  assert.equal(db.prepare("SELECT count(*) n FROM users WHERE id!='system-content'").get().n, 0);
  const session = randomBytes(24).toString("hex");
  const { createHash } = await import("node:crypto");
  db.exec("INSERT INTO users(id,username,display_name,role,password_hash,created_at) VALUES('smoke','smoke','QA','admin','!',1)");
  db.prepare("INSERT INTO auth_sessions VALUES(?,?,?,?)").run(
    createHash("sha256").update(session).digest("hex"),
    "smoke",
    Date.now() + 300000,
    Date.now(),
  );
  db.close();
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH });
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const width of [375, 768, 1366]) {
    await page.setViewportSize({ width, height: 850 });
    for (const route of [
      "/",
      "/academy/catalog",
      "/academy/contact",
      "/academy/mentors",
      "/academy/faq",
      "/academy/career",
      "/academy/about",
      "/academy/method",
      "/login",
    ]) {
      const response = await page.goto(route);
      assert.equal(response.status(), 200);
      await page.locator("h1").first().waitFor();
      assert.equal(await page.locator("html").getAttribute("lang"), "ka");
      assert.doesNotMatch(await page.locator("body").innerText(), /demo teacher|demo student|საცდელი სივრცე/i);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), route + " overflow " + width);
      if (route === "/" && process.env.SMOKE_SHOTS)
        await page.screenshot({ path: path.join(process.env.SMOKE_SHOTS, "academy-" + width + ".png") });
    }
  }
  for (const endpoint of ["demo", "register"])
    assert.equal((await context.request.post("/api/auth/" + endpoint, { data: {} })).status(), 404);
  assert.equal(
    (
      await context.request.post("/api/academy", { headers: { origin: "https://invalid.example" }, form: { action: "inquiry" } })
    ).status(),
    403,
  );
  assert.equal((await context.request.get("/api/academy/export")).status(), 401);
  await context.addCookies([{ name: "fc_auth", url: baseURL, value: session, httpOnly: true }]);
  await page.goto("/workspace");
  await page.getByText("გარე გადახდების აღრიცხვა").waitFor();
  assert.equal((await context.request.get("/api/academy/export?summary")).status(), 200);
  assert.deepEqual(errors, []);
  console.log("Production smoke passed");
} finally {
  await browser?.close();
  server.kill("SIGTERM");
  fs.rmSync(root, { recursive: true, force: true });
}
