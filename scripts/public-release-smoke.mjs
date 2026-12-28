// Run only against an isolated local sample classroom with PUBLIC_ACADEMY=true and OPEN_ACCESS=true.
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH });
try {
  const context = await browser.newContext({
    baseURL: "http://127.0.0.1:3395",
    locale: "ka-GE",
    viewport: { width: 375, height: 812 },
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const path of ["/", "/academy/catalog", "/academy/catalog/english", "/academy/pricing", "/academy/shop", "/academy/career", "/academy/method", "/academy/about", "/academy/faq"]) {
    assert.equal((await page.goto(path)).status(), 200);
    await page.locator("h1").first().waitFor();
    assert.equal(await page.locator('form[method="post"],[data-testid="demo-teacher"]').count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), path);
  }
  await page.getByRole("button", { name: "English" }).click();
  await page.getByRole("link", { name: "Classroom preview" }).first().waitFor();
  await page.goto("/academy/catalog?search=IELTS");
  await page.getByRole("link", { name: /IELTS preparation/ }).click();
  await page.getByRole("heading", { name: "IELTS preparation" }).waitFor();
  await page.setViewportSize({width: 1366, height: 850});
  await page.goto("/");
  await page.getByRole("link", { name: "Classroom preview" }).first().click();
  await page.getByText(/Shared classroom preview/).waitFor();
  await page.getByTestId("demo-teacher").click();
  await page.waitForURL("**/teacher");
  await page.getByRole("button", {name: "Switch role"}).click();
  await page.waitForURL("**/classroom-preview");
  await page.getByTestId("demo-student").click();
  await page.waitForURL("**/student");
  for (const path of ["/labs", "/library", "/subjects"]) {
    assert.equal((await page.goto(path)).status(), 200);
    await page.locator("main").first().waitFor();
  }
  assert.deepEqual(errors, []);
  console.log("Public site, catalog and classroom checks passed");
} finally {
  await browser.close();
}
