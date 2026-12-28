/**
 * Compare two already-built local, disposable instances.
 * Pass only test ports. This changes the locale of an anonymous request.
 * Install Lighthouse separately and supply its binary as LIGHTHOUSE_BIN.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { performance } from "node:perf_hooks";

const ports = process.argv.slice(2).map(Number);
if (ports.length !== 2 || !ports.every((p) => Number.isInteger(p) && p > 0 && p <= 65535))
  throw new Error("Expected baseline and candidate ports");
const urls = ports.map((p) => "http://localhost:" + p);
const results = urls.map((url) => ({ url, home: [], locale: [], audits: [] }));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "academy-lh-"));
const median = (values) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];
try {
  for (let i = 0; i < 22; i++) {
    for (const j of i % 2 ? [1, 0] : [0, 1]) {
      const item = results[j];
      for (const route of ["home", "locale"]) {
        const start = performance.now();
        const res =
          route === "home"
            ? await fetch(item.url + "/")
            : await fetch(item.url + "/api/locale", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: '{"locale":"ka"}',
              });
        if (!res.ok) throw new Error(String(res.status));
        const bytes = (await res.arrayBuffer()).byteLength;
        const ms = Number((performance.now() - start).toFixed(2));
        if (route === "home") item.htmlBytes = bytes;
        if (i > 0) item[route].push(ms);
      }
    }
  }
  for (let i = 0; i < 3; i++) {
    for (const j of i % 2 ? [1, 0] : [0, 1]) {
      const item = results[j];
      const file = path.join(dir, "audit.json");
      const run = spawnSync(
        process.env.LIGHTHOUSE_BIN || "lighthouse",
        [
          item.url + "/",
          "--only-categories=performance,accessibility,seo",
          '--extra-headers={"Accept-Language":"ka-GE,ka;q=0.9"}',
          "--output=json",
          "--output-path=" + file,
          "--chrome-flags=" + (process.env.LH_CHROME_FLAGS || "--headless"),
          "--quiet",
        ],
        { stdio: "inherit" },
      );
      if (run.status !== 0) throw run.error || new Error("Lighthouse failed");
      const { lighthouseVersion, categories, audits } = JSON.parse(fs.readFileSync(file, "utf8"));
      const sizes = Object.fromEntries(audits["resource-summary"].details.items.map((r) => [r.resourceType, r.transferSize]));
      const audit = {
        lighthouseVersion,
        ...Object.fromEntries(Object.entries(categories).map(([k, v]) => [k, v.score])),
        ...Object.fromEntries(
          ["first-contentful-paint", "largest-contentful-paint", "cumulative-layout-shift", "total-blocking-time"].map((k) => [
            k,
            audits[k].numericValue,
          ]),
        ),
        sizes,
      };
      item.audits.push(audit);
      console.error(item.url, audit.performance, audit["largest-contentful-paint"]);
    }
  }
  for (const item of results) {
    for (const key of ["home", "locale"]) {
      item[key + "MedianMs"] = median(item[key]);
      item[key + "P95Ms"] = item[key].toSorted((a, b) => a - b)[19];
    }
  }
  console.log(JSON.stringify(results, null, 2));
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
