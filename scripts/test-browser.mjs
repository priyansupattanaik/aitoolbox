/**
 * Browser interaction tests. SSR does not cover these.
 * Uses the real catalog snapshot and the real page. /api/recommend is mocked
 * so the suite does not spend NVIDIA quota.
 *
 * Run: node scripts/test-browser.mjs
 */
import { createServer } from "vite";
import { mkdirSync, readFileSync, writeFileSync, copyFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, firefox, webkit } from "playwright";
import AxeBuilder from "@axe-core/playwright";

const OUT = "artifacts/final-ux-ai-closure";
const SHOTS = `${OUT}/screenshots/after`;
mkdirSync(SHOTS, { recursive: true });
mkdirSync(`${OUT}/data`, { recursive: true });
mkdirSync(`${OUT}/screenshots/before`, { recursive: true });

const beforeDir = "artifacts/mass-market-ux-ai-refinement/screenshots/after";
for (const name of ["07-home-mobile-390x844.png", "01-home-desktop-1440x900.png"]) {
  const from = join(beforeDir, name);
  if (existsSync(from)) copyFileSync(from, join(OUT, "screenshots/before", name));
}

const snapshot = JSON.parse(readFileSync(join(tmpdir(), "aitoolbox-catalog.json"), "utf8"));
const tools = snapshot.tools.map((tool, index) => ({ ...tool, index }));
tools.push(
  { index: tools.length, id: "dup-marker", name: "DupAlpha", category: "productivity", categoryName: "Productivity", description: "duplicated-resource-marker alpha", shortDescription: "duplicated-resource-marker alpha", url: "https://dup-a.example/", added: "2026-01-01", editorsPick: "" },
  { index: tools.length + 1, id: "dup-marker", name: "DupBeta", category: "productivity", categoryName: "Productivity", description: "duplicated-resource-marker beta", shortDescription: "duplicated-resource-marker beta", url: "https://dup-b.example/", added: "2026-01-02", editorsPick: "" },
  { index: tools.length + 2, id: "unsafe-probe", name: "UnsafeLinkProbe", category: "productivity", categoryName: "Productivity", description: "unsafe-link-probe", shortDescription: "unsafe-link-probe", url: "javascript:alert(1)", added: "", editorsPick: "" },
  { index: tools.length + 3, id: "bare-probe", name: "BareNameOnly", category: "productivity", categoryName: "Productivity", description: "", shortDescription: "", url: "https://bare.example/", added: "", editorsPick: "", source: "" }
);
const groups = new Map();
for (const tool of tools) {
  if (!groups.has(tool.category)) {
    groups.set(tool.category, { category: { id: tool.category, name: tool.categoryName || tool.category, description: "" }, tools: [] });
  }
  groups.get(tool.category).tools.push(tool);
}
const catalog = { groups: [...groups.values()], counts: { entries: tools.length, categories: groups.size } };
const catalogBody = JSON.stringify(catalog);
const imageTool = tools.find((tool) => tool.category === "image-generation" && tool.url?.startsWith("http"));
const videoTool = tools.find((tool) => tool.category === "video-generation" && tool.url?.startsWith("http"));

const vite = await createServer({
  server: { port: 4178, strictPort: true },
  logLevel: "error",
});
await vite.listen();
const base = "http://127.0.0.1:4178";

const report = { browsers: {}, axe: [], screenshots: [], failures: [], metrics: {} };
let catalogMode = "ok";
let recommendMode = "success";
const recommendLog = [];

function recommendBody(query) {
  if (recommendMode === "error") {
    return { status: 502, body: { error: "The AI assistant couldn't answer just now. Please try again in a moment." } };
  }
  if (recommendMode === "empty") return { status: 200, body: { picks: [] } };
  if (recommendMode === "second") {
    return { status: 200, body: { picks: [{ id: videoTool.id, reason: videoTool.description.slice(0, 140) || videoTool.name }] } };
  }
  return {
    status: 200,
    body: { picks: [{ id: imageTool.id, reason: (imageTool.shortDescription || imageTool.description).slice(0, 140) }] },
  };
}

async function attachRoutes(page) {
  await page.route("**/api/catalog", (route) => {
    if (catalogMode === "fail") {
      return route.fulfill({ status: 502, contentType: "application/json", body: "{}" });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { etag: "browser-fixture" },
      body: catalogBody,
    });
  });
  await page.route("**/api/recommend", async (route) => {
    const query = JSON.parse(route.request().postData() || "{}").query || "";
    const started = Date.now();
    recommendLog.push({ query, mode: recommendMode, at: started });
    if (recommendMode === "hang") await new Promise((resolve) => setTimeout(resolve, 20000));
    if (recommendMode === "late") await new Promise((resolve) => setTimeout(resolve, 700));
    const result = recommendBody(query);
    if (route.request().postData() == null) return;
    try {
      await route.fulfill({ status: result.status, contentType: "application/json", body: JSON.stringify(result.body) });
    } catch {
      /* cancelled */
    }
  });
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function runChromium() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await attachRoutes(page);
  const notes = [];

  catalogMode = "fail";
  await page.goto(base);
  await page.getByRole("heading", { name: "Unable to load the directory" }).waitFor();
  catalogMode = "ok";
  await page.getByRole("button", { name: "Retry" }).click();
  await page.getByRole("heading", { name: "Find the right AI tool." }).waitFor();
  notes.push("catalog retry");

  const inputs = await page.locator("input").count();
  assert(inputs === 1, `expected one text field on the home page, found ${inputs}`);
  notes.push("one discovery input");

  await page.locator("#search-input").fill("video");
  await page.waitForTimeout(200);
  const searchHeading = await page.locator("#directory-title").innerText();
  assert(/video/i.test(searchHeading), "search heading follows the query");
  const beforeCount = await page.locator("#results-count").innerText();
  notes.push(`search video: ${beforeCount}`);

  await page.getByRole("button", { name: "Create images" }).click();
  await page.waitForTimeout(200);
  const imageHeading = await page.locator("#directory-title").innerText();
  assert(/create images/i.test(imageHeading), "task shortcut sets the documented query");
  const imageCount = await page.locator("#results-count").innerText();
  notes.push(`create images: ${imageCount}`);
  assert(!/34 tools/.test(imageCount), "create images is no longer the old 34-hit word search");

  await page.locator("#search-input").fill("");
  await page.getByRole("button", { name: /Browse all|Categories/ }).first().click();
  await page.getByRole("button", { name: /Image Generation/ }).click();
  await page.waitForTimeout(200);
  assert(/Image Generation/.test(await page.locator("#directory-title").innerText()), "category filter applies");
  notes.push("category filter");

  await page.locator("#sort-select").selectOption("newest");
  assert(page.url().includes("sort=newest"), "sort is stored in the URL");
  notes.push("sort");

  await page.getByRole("button", { name: "All tools" }).click();
  await page.locator("#search-input").fill("");
  await page.getByRole("button", { name: /Show all/ }).click();
  const showFewer = page.getByRole("button", { name: "Show fewer" });
  await showFewer.waitFor();
  await showFewer.click();
  notes.push("show all");

  await page.getByRole("button", { name: "Next", exact: true }).click();
  const pageLabel = await page.locator("#results-count").innerText();
  assert(/25/.test(pageLabel), `pagination should move past the first page, got ${pageLabel}`);
  notes.push(`pagination: ${pageLabel}`);

  await page.getByRole("button", { name: "View all newest" }).click();
  assert(page.url().includes("sort=newest"), "recently added opens newest");
  notes.push("recently added");

  await page.getByRole("button", { name: /Editor's Picks/ }).click();
  assert(/Editor/.test(await page.locator("#directory-title").innerText()), "editor's picks opens");
  notes.push("editor's picks");

  await page.getByRole("link", { name: "AI ToolBox home" }).click();
  assert((await page.locator("#search-input").inputValue()) === "", "brand reset clears the query");
  notes.push("brand reset");

  await page.locator("#search-input").fill("duplicated-resource-marker");
  await page.waitForTimeout(150);
  const dupText = await page.locator("#directory").innerText();
  assert(dupText.includes("DupAlpha") && dupText.includes("DupBeta"), "duplicate ids both remain visible in the directory");
  notes.push("duplicate ids");

  await page.locator("#search-input").fill("UnsafeLinkProbe");
  await page.waitForTimeout(150);
  const html = await page.content();
  assert(!/javascript:/i.test(html), "unsafe URLs are not linked");
  assert(html.includes("UnsafeLinkProbe"), "the unsafe entry still renders");
  notes.push("unsafe link");

  await page.locator("#search-input").fill("BareNameOnly");
  await page.waitForTimeout(150);
  assert((await page.locator("#directory").innerText()).includes("BareNameOnly"), "missing metadata still shows the name");
  notes.push("missing metadata");

  await page.keyboard.press("Escape");
  await page.locator("body").click();
  await page.keyboard.press("/");
  assert(await page.evaluate(() => document.activeElement?.id === "search-input"), "slash focuses search");
  notes.push("keyboard slash");

  await page.locator("#search-input").fill("help me create an image");
  const callsBefore = recommendLog.length;
  await page.waitForTimeout(200);
  assert(recommendLog.length === callsBefore, "typing does not call Ask AI");
  await page.getByRole("button", { name: "Ask AI" }).last().click();
  assert((await page.locator("#directory").getAttribute("hidden")) !== null, "AI mode hides the directory");
  assert((await page.locator("input").count()) === 1, "AI mode still has one input");
  recommendMode = "success";
  await page.getByRole("button", { name: "Find tools" }).click();
  await page.getByText(imageTool.name).first().waitFor();
  notes.push("AI success");
  await page.screenshot({ path: join(SHOTS, "ai-success-1440.png") });

  await page.locator("#search-input").fill("help me create an image please");
  assert(/has changed/.test(await page.locator("#ask-panel").innerText()), "edited text does not pretend to be the submitted query");
  notes.push("query edit association");

  await page.getByRole("button", { name: "Directory", exact: true }).click();
  assert((await page.locator("#search-input").inputValue()).includes("please"), "directory mode keeps the query");
  assert((await page.locator("#directory").getAttribute("hidden")) === null, "directory returns");
  notes.push("return to directory");

  await page.getByRole("button", { name: "Ask AI" }).last().click();
  recommendMode = "error";
  await page.locator("#search-input").fill("video editor");
  await page.getByRole("button", { name: "Find tools" }).click();
  await page.getByText("The AI assistant could not answer").waitFor();
  const errorText = await page.locator("#ask-panel").innerText();
  assert(/not an AI suggestion|Directory search finds/i.test(errorText), "fallback is labelled as directory search");
  notes.push("AI error fallback");
  await page.screenshot({ path: join(SHOTS, "ai-error-1440.png") });

  recommendMode = "hang";
  await page.getByRole("button", { name: "Try again" }).click();
  await page.getByRole("button", { name: "Cancel" }).first().click();
  await page.waitForTimeout(200);
  assert(!/Finding tools/.test(await page.locator("#ask-panel").innerText()), "cancel stops the pending request");
  notes.push("cancel");

  recommendMode = "late";
  await page.locator("#search-input").fill("first request about images");
  await page.getByRole("button", { name: "Find tools" }).click();
  recommendMode = "second";
  await page.locator("#search-input").fill("second request about video editing now");
  await page.getByRole("button", { name: "Find tools" }).click();
  await page.getByText(videoTool.name).first().waitFor({ timeout: 8000 });
  await page.waitForTimeout(900);
  const finalPanel = await page.locator("#ask-panel").innerText();
  assert(finalPanel.includes(videoTool.name), "the later request wins");
  assert(!finalPanel.includes("first request about images"), "an older query is not shown as the answer");
  notes.push("late response");

  recommendMode = "empty";
  await page.locator("#search-input").fill("quantum toaster for a goldfish");
  await page.getByRole("button", { name: "Find tools" }).click();
  await page.getByText("Nothing in this directory fits yet").waitFor();
  notes.push("no-match");

  const viewports = [
    [1920, 1080], [1440, 900], [1366, 768], [1280, 800], [1024, 768], [1024, 1366],
    [834, 1194], [768, 1024], [430, 932], [390, 844], [375, 812], [360, 800], [320, 568],
    [844, 390], [719, 800], [720, 800],
  ];
  await page.getByRole("button", { name: "Directory", exact: true }).click();
  const queryAtResize = "create images";
  await page.locator("#search-input").fill(queryAtResize);
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(80);
    const value = await page.locator("#search-input").inputValue();
    assert(value === queryAtResize, `query survived resize to ${width}x${height}`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (overflow > 2) report.failures.push(`horizontal overflow ${overflow}px at ${width}x${height}`);
    if (width === 1440 || width === 390 || width === 320) {
      report.metrics[`firstResultTop_${width}x${height}`] = await page.evaluate(() => {
        const card = document.querySelector("#directory li");
        return card ? Math.round(card.getBoundingClientRect().top) : null;
      });
      report.metrics[`domNodes_${width}x${height}`] = await page.evaluate(() => document.querySelectorAll("*").length);
    }
    if ([1920, 1440, 1280, 1024, 834, 768, 390, 375, 360, 320, 844].includes(width) || height === 390) {
      const file = `home-${width}x${height}.png`;
      await page.screenshot({ path: join(SHOTS, file) });
      report.screenshots.push(file);
    }
  }
  notes.push("resize matrix");

  await page.setViewportSize({ width: 390, height: 844 });
  const opener = page.getByRole("button", { name: "Browse all categories" });
  await opener.click();
  const dialog = page.getByRole("dialog", { name: "All categories" });
  await dialog.waitFor();
  await page.waitForTimeout(60);
  const focusInside = await page.evaluate(() => Boolean(document.activeElement?.closest("[role='dialog']")));
  assert(focusInside, "opening the category sheet moves focus inside it");
  await page.keyboard.press("Shift+Tab");
  const stillInside = await page.evaluate(() => Boolean(document.activeElement?.closest("[role='dialog']")));
  assert(stillInside, "shift-tab stays inside the category sheet");
  await page.keyboard.press("Escape");
  assert((await page.getByRole("dialog").count()) === 0, "escape closes the mobile drawer");
  assert(await opener.evaluate((node) => document.activeElement === node), "closing the sheet restores focus");
  notes.push("mobile drawer");
  await page.screenshot({ path: join(SHOTS, "mobile-390-search.png"), fullPage: false });

  await page.emulateMedia({ reducedMotion: "reduce" });
  const animation = await page.evaluate(() => getComputedStyle(document.querySelector(".logo-a") || document.body).animationName);
  notes.push(`reduced motion animation: ${animation}`);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("link", { name: "AI ToolBox home" }).click();
  report.axe.push({ state: "home", ...(await axeSummary(page)) });
  await page.locator("#search-input").fill("video editor");
  await page.waitForTimeout(150);
  report.axe.push({ state: "search", ...(await axeSummary(page)) });
  await page.getByRole("button", { name: "Ask AI" }).last().click();
  report.axe.push({ state: "ai-form", ...(await axeSummary(page)) });

  await page.getByRole("button", { name: "Directory", exact: true }).click();
  await page.getByRole("button", { name: /Browse all|Categories/ }).first().click();
  report.axe.push({ state: "categories", ...(await axeSummary(page)) });
  await page.keyboard.press("Escape");
  recommendMode = "success";
  await page.getByRole("button", { name: "Ask AI" }).last().click();
  await page.locator("#search-input").fill("help me create an image");
  await page.getByRole("button", { name: "Find tools" }).click();
  await page.getByText(imageTool.name).first().waitFor();
  report.axe.push({ state: "ai-success", ...(await axeSummary(page)) });
  recommendMode = "error";
  await page.getByRole("button", { name: "Find tools" }).click();
  await page.getByText("The AI assistant could not answer").waitFor();
  report.axe.push({ state: "ai-error", ...(await axeSummary(page)) });

  await browser.close();
  report.browsers.chromium = { ok: report.failures.length === 0, notes };
}

async function axeSummary(page) {
  const axe = await new AxeBuilder({ page }).analyze();
  const serious = axe.violations.filter((item) => item.impact === "serious" || item.impact === "critical");
  if (serious.length) report.failures.push(`axe: ${serious.map((item) => item.id).join(", ")}`);
  const brief = (item) => ({
    id: item.id,
    impact: item.impact,
    help: item.help,
    nodes: item.nodes.slice(0, 3).map((node) => ({
      target: node.target,
      html: node.html?.slice(0, 180),
      fg: node.any?.[0]?.data?.fgColor,
      bg: node.any?.[0]?.data?.bgColor,
      contrast: node.any?.[0]?.data?.contrastRatio,
    })),
  });
  return {
    violations: axe.violations.length,
    serious: serious.map(brief),
    other: axe.violations.filter((item) => item.impact !== "serious" && item.impact !== "critical").map(brief),
  };
}

async function smoke(engine, name) {
  let browser;
  try {
    browser = await engine.launch();
  } catch (error) {
    report.browsers[name] = { available: false, error: String(error.message || error).slice(0, 240) };
    return;
  }
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  await attachRoutes(page);
  catalogMode = "ok";
  await page.goto(base);
  await page.getByRole("heading", { name: "Find the right AI tool." }).waitFor();
  await page.locator("#search-input").fill("make videos");
  await page.waitForTimeout(200);
  const heading = await page.locator("#directory-title").innerText();
  await browser.close();
  report.browsers[name] = { available: true, heading };
}

try {
  await runChromium();
  await smoke(firefox, "firefox");
  await smoke(webkit, "webkit");
} catch (error) {
  report.failures.push(String(error.stack || error).slice(0, 2000));
} finally {
  await vite.close();
  writeFileSync(`${OUT}/data/browser-results.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ failures: report.failures, browsers: report.browsers, axe: report.axe }, null, 2));
  if (report.failures.length) process.exit(1);
}
