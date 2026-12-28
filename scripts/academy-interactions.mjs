// Run against a local production build with PUBLIC_ACADEMY=true and no private data.
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH });
try {
  const page = await browser.newPage({
    baseURL: "http://127.0.0.1:" + Number(process.argv[2] || 3395),
    locale: "ka-GE",
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await page.locator(".ac-cap").evaluate((img) => img.decode());
    const position = () => page.locator(".ac-cap").evaluate((el) => getComputedStyle(el).transform);
    const start = await position();
    await page.waitForTimeout(200);
    assert.notEqual(await position(), start, "cap moves without input");
    assert.ok(await page.locator(".ac-class").isVisible());
    assert.equal(await page.locator(".ac-area").count(), 4);
    assert.ok(
      await page.evaluate(() =>
        [...document.querySelectorAll(".ac-bar,.ac-copy,.ac-area,.ac-area>div,.ac-actions")].every(
          (e) => e.scrollWidth <= e.clientWidth + 1,
        ),
      ),
      String(width),
    );
  }

  await page.locator(".ac-motion").click();
  assert.equal(await page.locator(".ac-cap").evaluate((e) => getComputedStyle(e).animationPlayState), "paused");
  assert.equal(
    await page
      .locator(".ac-area img")
      .first()
      .evaluate((e) => getComputedStyle(e).animationPlayState),
    "paused",
  );
  await page.locator(".ac-motion").click();
  await page.mouse.move(910, 345);
  assert.ok(await page.locator(".ac-scene").evaluate((el) => el.style.getPropertyValue("--rx")));
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await page.locator(".ac-motion").isVisible(), false);
  assert.equal(await page.locator(".ac-cap").evaluate((e) => getComputedStyle(e).animationName), "none");
  const trigger = page.locator(".ac-actions .ac-secondary");
  await trigger.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  assert.equal(await page.getByRole("dialog").count(), 0);
  await trigger.click();
  await page.locator(".ac-answer").first().click();
  await page.locator(".ac-finder .ac-text").click();
  await page.getByRole("button", { name: "ტექნოლოგიები" }).click();
  await page.locator(".ac-answer").first().click();
  await page.locator(".ac-answer").last().click();
  await page.waitForURL("**/academy/catalog?area=code&level=0");
  await page.locator(".ac-course").first().waitFor();
  assert.equal(await page.locator(".ac-course").count(), 4);
  await page.locator(".ac-course").first().click();
  await page.locator(".ac-detail h1").waitFor();
  await page.locator(".ac-detail a").first().click();
  await page.waitForURL("**/academy/catalog?area=code&level=0");
  await page.locator('.ac-filters select[name="area"]').selectOption("");
  await page.locator('input[type="search"]').fill("ielts");
  await page.locator(".ac-filters .cta").click();
  await page.waitForURL("**/academy/catalog?search=ielts**");
  await page.locator(".ac-course h3").filter({ hasText: /IELTS/ }).waitFor();
  assert.equal(await page.locator(".ac-course").count(), 1);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.locator(".ac-narrow summary").click();
  await page.locator('.ac-narrow a[href="/academy/faq"]').click();
  await page.locator(".ac-faq summary").first().click();
  await page.locator(".ac-faq details[open] p").waitFor();
  await page.locator(".ac-lang").click();
  await page.locator("html[lang=en]").waitFor();
  await page.goto("/");
  await page.getByText("Build tomorrow.").waitFor();
  assert.equal(await page.locator("html").getAttribute("lang"), "en");
  assert.deepEqual(errors, []);
  console.log("Academy interaction checks passed");
} finally {
  await browser.close();
}
