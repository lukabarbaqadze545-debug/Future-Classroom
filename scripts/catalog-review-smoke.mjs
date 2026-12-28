// Run with VERCEL=1 VERCEL_ENV=preview at both build and start and no origin.
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH });
try {
  const context = await browser.newContext({ locale: "ka-GE", baseURL: "http://127.0.0.1:3395", viewport: { width: 375, height: 812 } });
  const page = await context.newPage();
  for (const path of ["/", "/academy/catalog", "/academy/catalog/english", "/academy/pricing", "/academy/shop", "/academy/career"]) {
    assert.equal((await page.goto(path)).status(), 200);
    await page.getByText(/კატალოგის საცდელი ვერსია/).waitFor();
    assert.equal(await page.locator('form[method="post"],a[href="/login"],a[href="/workspace"]').count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  }
  await page.getByRole("button", { name: "English" }).click();
  await page.getByText(/Catalog preview/).waitFor();
  await page.goto("/academy/catalog?search=IELTS");
  await page.getByRole("link", { name: /IELTS preparation/ }).click();
  await page.getByRole("heading", { name: "IELTS preparation" }).waitFor();
  for (const path of ["/workspace", "/login", "/api/academy", "/api/auth/demo"]) {
    const res = await context.request.fetch(path, { method: path.startsWith("/api/") ? "POST" : "GET", maxRedirects: 0 });
    assert.equal(res.status(), 307);
    assert.equal(res.headers().location, "/academy");
  }
  console.log("Read-only catalog checks passed");
} finally {
  await browser.close();
}
