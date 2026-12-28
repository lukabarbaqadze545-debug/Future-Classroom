import { afterEach, expect, it, vi } from "vitest";
import { catalogReview } from "@/lib/academy/review";
import { demoSignInEnabled, seedDemoEnabled } from "@/lib/config";
import nextConfig from "../../next.config";

afterEach(() => vi.unstubAllEnvs());

it("limits the origin-free Vercel catalog to preview deployments and rejects demo authentication", async () => {
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("VERCEL_ENV", "preview");
  vi.stubEnv("ACADEMY_ORIGIN", "");
  vi.stubEnv("ACADEMY_PREVIEW", "true");
  expect(catalogReview()).toBe(true);
  expect(demoSignInEnabled()).toBe(false);
  expect(seedDemoEnabled()).toBe(false);
  expect(await nextConfig.rewrites!()).toEqual([]);

  vi.stubEnv("VERCEL_ENV", "production");
  expect(catalogReview()).toBe(false);
  await expect(nextConfig.rewrites!()).rejects.toThrow("ACADEMY_ORIGIN");

  vi.stubEnv("ACADEMY_ORIGIN", "https://school.example.org");
  for (const stage of ["preview", "production"]) {
    vi.stubEnv("VERCEL_ENV", stage);
    expect(catalogReview()).toBe(false);
    expect(await nextConfig.rewrites!()).toMatchObject({
      beforeFiles: [{ destination: "https://school.example.org/:path*" }],
    });
  }
});
