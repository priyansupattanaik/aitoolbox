/**
 * Performance measurements against the local production build.
 * Desktop and mobile-emulated Lighthouse-style metrics are not run here; this
 * records the browser's own timings plus DOM size and transfer size.
 *
 * Run: node scripts/perf-check.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const BASE = process.env.PREVIEW_URL || "http://127.0.0.1:4173";
const OUT = process.env.PERF_DIR || "artifacts/final-ux-ai-closure";
mkdirSync(`${OUT}/data`, { recursive: true });

const browser = await chromium.launch();
const report = { at: new Date().toISOString(), runs: [] };

for (const [label, viewport] of [
  ["desktop-1440x900", { width: 1440, height: 900 }],
  ["mobile-390x844", { width: 390, height: 844 }],
]) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const bytes = { js: 0, css: 0, total: 0 };
  page.on("response", async (response) => {
    const type = response.request().resourceType();
    const length = Number(response.headers()["content-length"] || 0);
    bytes.total += length;
    if (type === "script") bytes.js += length;
    if (type === "stylesheet") bytes.css += length;
  });

  const started = Date.now();
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  const domContentLoaded = Date.now() - started;
  await page.waitForFunction(() => document.querySelector("#results-count") && !/Loading/i.test(document.querySelector("#results-count").textContent), { timeout: 30000 });
  const catalogReady = Date.now() - started;

  const vitals = await page.evaluate(async () => {
    const lcp = await new Promise((resolve) => {
      let value = 0;
      try {
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          value = entries[entries.length - 1]?.startTime || value;
        }).observe({ type: "largest-contentful-paint", buffered: true });
      } catch {
        // unsupported
      }
      setTimeout(() => resolve(Math.round(value)), 1200);
    });
    const cls = await new Promise((resolve) => {
      let value = 0;
      try {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) if (!entry.hadRecentInput) value += entry.value;
        }).observe({ type: "layout-shift", buffered: true });
      } catch {
        // unsupported
      }
      setTimeout(() => resolve(Number(value.toFixed(4))), 1200);
    });
    const nav = performance.getEntriesByType("navigation")[0];
    return {
      lcpMs: lcp,
      cls,
      domNodes: document.getElementsByTagName("*").length,
      domContentLoadedMs: Math.round(nav?.domContentLoadedEventEnd || 0),
      loadEventMs: Math.round(nav?.loadEventEnd || 0),
    };
  });

  // Search latency: input event to the frame after React commits the new list.
  // The earlier version waited for the result-count text to change, so a query
  // that legitimately produced the same count waited for its 5 s timeout. That
  // measured the timeout, not the application.
  const samples = [];
  const counts = [];
  for (const query of ["video", "logo", "transcribe", "local llm", "pdf summary", "a", "", "video"]) {
    const ms = await page.evaluate(async (value) => {
      const input = document.querySelector("#search-input");
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
      const t0 = performance.now();
      setter.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return Math.round(performance.now() - t0);
    }, query);
    samples.push(ms);
    counts.push((await page.locator("#results-count").innerText()).slice(0, 40));
  }
  await page.waitForTimeout(50);
  const sorted = [...samples].sort((a, b) => a - b);
  const percentile = (p) => sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)];

  report.runs.push({
    viewport: label,
    domContentLoaded,
    catalogReady,
    ...vitals,
    searchLatencyMs: {
      samples,
      counts,
      median: percentile(50),
      p95: percentile(95),
      min: sorted[0],
      max: sorted[sorted.length - 1],
    },
    transferBytes: bytes,
  });
  await context.close();
}

await browser.close();
writeFileSync(`${OUT}/data/perf.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
