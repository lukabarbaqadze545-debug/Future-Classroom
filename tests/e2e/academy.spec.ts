import { test, expect } from "@playwright/test";
import { userPage, expectNoHorizontalScroll, unique } from "./helpers";

test("mobile catalog, Georgian switch, preference scoring, sandbox cart and history", async ({ browser }) => {
  const { page, context, errors } = await userPage(browser, "mariam", { width: 375, height: 812 });
  await page.goto("/academy");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectNoHorizontalScroll(page);
  await page.getByRole("button", { name: "ქართული" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ka");
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.goto("/academy/catalog");
  await page.locator('[name="search"]').fill("Web development");
  await page.locator('[name="level"]').selectOption("0");
  await page.getByRole("button", { name: "Find a course" }).click();
  await expect(page.getByText(/Preferences matched 1\/1/)).toBeVisible();
  await expectNoHorizontalScroll(page);
  await page.getByRole("link", { name: /Web development/ }).click();
  await expect(page.getByText("Study plan")).toBeVisible();
  await page.getByRole("button", { name: /Add to test cart/ }).click();
  await page.getByRole("button", { name: "Confirm test order" }).click();
  await expect(page.getByText("Test orders and practice access")).toBeVisible();
  await expect(page.getByText("Structure HTML")).toBeVisible();
  await expectNoHorizontalScroll(page);
  expect(errors).toEqual([]);
  await context.close();
});
test("mentor drafts, admin publishes, student enrolls and sends an inquiry", async ({ browser }) => {
  const teacher = await userPage(browser, "nino"),
    admin = await userPage(browser, "admin"),
    student = await userPage(browser, "mariam");
  const title = unique("Workshop");
  await teacher.page.goto("/workspace");
  await teacher.page.locator('input[name="title"]').first().fill(title);
  await teacher.page.locator('textarea[name="description"]').first().fill("Guided practice");
  await teacher.page.getByRole("button", { name: "Create course" }).click();
  const group = teacher.page.locator("article").filter({ hasText: title });
  await group.getByRole("button", { name: /Append lesson/ }).click();
  await expect(group.getByText(/^1\. /)).toBeVisible();
  await student.page.goto("/academy/contact");
  await student.page.locator('[name="email"]').fill("learner@example.org");
  await student.page.locator('[name="interest"]').fill(title);
  await student.page.getByRole("checkbox").check();
  await student.page.getByRole("button", { name: "Send inquiry" }).click();
  await expect(student.page.getByText("Saved successfully")).toBeVisible();
  await admin.page.goto("/workspace");
  await expect(admin.page.getByText(/learner@example.org/)).toBeVisible();
  await admin.page.locator("article").filter({ hasText: title }).getByRole("button", { name: "Publish", exact: true }).click();
  await expect(admin.page.getByRole("button", { name: "Unpublish" }).first()).toBeVisible();
  await student.page.goto("/academy/catalog");
  await student.page.getByRole("link", { name: new RegExp(title) }).click();
  await student.page.getByRole("button", { name: "Enroll" }).click();
  await expect(student.page.getByText(/Lessons opened/).first()).toBeVisible();
  for (const { context, errors } of [teacher, admin, student]) {
    expect(errors).toEqual([]);
    await context.close();
  }
});
test("returning sessions, private exports and CV builder", async ({ browser }) => {
  const context = await browser.newContext();
  const login = await context.request.post("/api/auth/login", { data: { username: "mariam", password: "demo1234", remember: true } });
  expect(login.ok()).toBeTruthy();
  const state = await context.storageState();
  const session = state.cookies.find((c) => c.name === "fc_auth")!;
  expect(session.httpOnly).toBe(true);
  expect(session.expires).toBeGreaterThan(Date.now() / 1000 + 29 * 86400);
  const returning = await browser.newContext({ storageState: state });
  expect((await returning.request.get("/api/academy/export?summary")).status()).toBe(403);
  expect((await returning.request.get("/api/academy/export")).status()).toBe(200);
  const page = await returning.newPage();
  await page.goto("/cv");
  await page.locator("textarea").fill("My work");
  await expect(page.locator("article")).toContainText("My work");
  await context.request.post("/api/auth/logout");
  expect((await returning.request.get("/api/academy/export")).status()).toBe(401);
  await context.close();
  await returning.close();
});
