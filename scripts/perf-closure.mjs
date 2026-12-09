/**
 * Local performance sample for the closure build. No NVIDIA calls.
 * Catalog is the temp snapshot, served through a mocked /api/catalog.
 * Run: node scripts/perf-closure.mjs
 */
import { preview } from "vite";
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

const snapshot = JSON.parse(readFileSync(join(tmpdir(), "aitoolbox-catalog.json"), "utf8"));
const tools = snapshot.tools.map((tool, index) => ({ ...tool, index }));
const groups = new Map();
for (const tool of tools) {
  if (!groups.has(tool.category)) {
    groups.set(tool.category, { category: { id: tool.category, name: tool.categoryName || tool.category, description: "" }, tools: [] });
  }
  groups.get(tool.category).tools.push(tool);
}
const catalogBody = JSON.stringify({ groups: [...groups.values()], counts: { entries: tools.length, categories: groups.size } });

const assets = readdirSync("dist/assets").filter((name) => name.startsWith("index-"));
const bundle = {};
for (const name of assets) {
  const raw = readFileSync(join("dist/assets", name));
  const kind = name.endsWith(".css") ? "css" : "js";
  bundle[kind] = { file: name, bytes: raw.length, gzipBytes: gzipSync(raw).length };
}

const vite = await preview({ preview: { port: 4182, strictPort: true }, logLevel: "error" });
const browser = await chromium.launch();
const samples = [];

for (const viewport of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
]) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) window.__cls += entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.route("**/api/catalog", (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: catalogBody,
  }));
  const started = Date.now();
  await page.goto("http://127.0.0.1:4182");
  await page.getByRole("heading", { name: "Find the right AI tool." }).waitFor();
  await page.locator("#directory li").first().waitFor();
  const catalogReadyMs = Date.now() - started;
  const searchStarted = Date.now();
  await page.locator("#search-input").fill("video editor");
  await page.locator("#directory-title").filter({ hasText: "video editor" }).waitFor();
  const searchMs = Date.now() - searchStarted;
  const measured = await page.evaluate(() => ({
    cls: Number(window.__cls.toFixed(4)),
    domNodes: document.querySelectorAll("*").length,
    firstResultTop: Math.round(document.querySelector("#directory li").getBoundingClientRect().top),
  }));
  samples.push({ viewport: viewport.name, ...viewport, catalogReadyMs, searchMs, ...measured });
  await context.close();
}

await browser.close();
await vite.close();
mkdirSync("artifacts/final-ux-ai-closure/data", { recursive: true });
const report = {
  at: new Date().toISOString(),
  note: "vite preview of the production build, with /api/catalog mocked from the local snapshot. Not a Lighthouse score. Catalog-ready time includes the mocked response.",
  bundle,
  samples,
};
writeFileSync("artifacts/final-ux-ai-closure/data/performance.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
