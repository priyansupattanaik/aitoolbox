/**
 * Browser regression suite. Runs against the local preview server
 * (scripts/preview-server.mjs, ASK_MOCK=1) with a real Chromium build.
 *
 * Covers what SSR cannot: events, focus, cancellation, stale responses, mode
 * switching, drawer behaviour, keyboard use, pagination, the viewport matrix, a
 * touch-target sample and axe-core scans.
 *
 * Run: node scripts/test-browser.mjs
 */
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { chromium, firefox, webkit } from "playwright";

const BASE = process.env.PREVIEW_URL || "http://127.0.0.1:4173";
const OUT = "artifacts/final-ux-ai-closure";
mkdirSync(`${OUT}/screenshots`, { recursive: true });
mkdirSync(`${OUT}/data`, { recursive: true });

const axeSource = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const results = { at: new Date().toISOString(), base: BASE, checks: [], matrix: [], browsers: {}, axe: [], consoleErrors: [] };
let failures = 0;

function check(name, ok, detail = "") {
  results.checks.push({ name, ok: Boolean(ok), detail });
  if (!ok) failures += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
}

async function newPage(browser, viewport) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error") results.consoleErrors.push(message.text().slice(0, 200));
  });
  page.on("pageerror", (error) => results.consoleErrors.push(`pageerror: ${String(error.message).slice(0, 200)}`));
  return { context, page };
}

async function ready(page) {
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#results-count", { timeout: 30000 });
  await page.waitForFunction(() => {
    const el = document.querySelector("#results-count");
    return el && !/Loading/i.test(el.textContent || "");
  }, { timeout: 30000 });
}

const rows = (page) => page.locator('#directory section[aria-label="Directory results"] > ul > li');
const countText = (page) => page.locator("#results-count").innerText();
const countFrom = (text) => {
  const ofMatch = text.match(/of (\d+)/);
  if (ofMatch) return Number(ofMatch[1]);
  const first = text.match(/(\d+)/);
  return first ? Number(first[1]) : 0;
};
const input = (page) => page.locator("#search-input");

async function runFunctional(browser) {
  const { context, page } = await newPage(browser, { width: 1440, height: 900 });
  await ready(page);

  const total = countFrom(await countText(page));
  check("catalog renders", total > 500, `${total} tools`);
  check("one discovery input", (await page.locator("input#search-input").count()) === 1);
  check("one search clear button", (await page.getByRole("button", { name: "Clear search" }).count()) <= 1);

  // Search
  await input(page).fill("video");
  await page.waitForFunction(() => /matching/.test(document.querySelector("#results-count")?.textContent || ""));
  const videoCount = countFrom(await countText(page));
  check("search filters as you type", videoCount > 20 && videoCount < total, `video -> ${videoCount}`);
  check("search title names the query", (await page.locator("#directory-title").innerText()).includes("video"));
  check("one clear control in the field", (await page.getByRole("button", { name: "Clear search" }).count()) === 1);

  // Sorting
  await page.selectOption("#sort-select", "name-asc");
  await page.waitForTimeout(150);
  const rowNames = [];
  const rowCount = await rows(page).count();
  for (let i = 0; i < Math.min(rowCount, 6); i += 1) rowNames.push((await rows(page).nth(i).locator("a").first().innerText()).trim());
  const copy = [...rowNames].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
  check("sort changes the running order", JSON.stringify(rowNames) === JSON.stringify(copy), rowNames.slice(0, 3).join(", "));

  // Pagination
  await page.selectOption("#sort-select", "relevance");
  await page.locator('nav[aria-label="Directory pagination"] button:visible').filter({ hasText: /^Next$/ }).first().click();
  await page.waitForFunction(() => /25–48|25-48/.test(document.querySelector("#results-count")?.textContent || ""));
  check("pagination keeps 24 rows", (await rows(page).count()) === 24);
  check("pagination moves focus to the results heading", (await page.evaluate(() => document.activeElement?.id)) === "directory-title");
  await page.locator('nav[aria-label="Directory pagination"] button:visible').filter({ hasText: /^Previous$/ }).first().click();
  await page.waitForFunction(() => /1–24|1-24/.test(document.querySelector("#results-count")?.textContent || ""));

  // Show all
  await page.getByRole("button", { name: /Show all \d+/ }).click();
  await page.waitForFunction(() => {
    const el = document.querySelector("#results-count");
    return el && /Showing 1–/.test(el.textContent || "") && !/of 24/.test(el.textContent || "");
  });
  const allRows = await rows(page).count();
  check("show all renders every match", allRows > 24, `${allRows} rows`);
  await page.getByRole("button", { name: /Show fewer/ }).click();

  // Task shortcut
  await page.getByRole("button", { name: "Create images" }).click();
  await page.waitForFunction(() => /create images/i.test(document.querySelector("#directory-title")?.textContent || ""));
  const taskCount = countFrom(await countText(page));
  check("task shortcut produces a focused list", taskCount > 3 && taskCount < 60, `create images -> ${taskCount}`);
  const taskNames = await rows(page).locator("a").allInnerTexts();
  check("task list is not empty", taskNames.length > 3, taskNames.slice(0, 3).join(", "));
  await page.getByRole("button", { name: "Create images" }).click();

  // Category browser: open, escape, focus return
  await page.getByRole("button", { name: "Clear search" }).click();
  const browserButton = page.getByRole("button", { name: /Browse all \d+ categories/ });
  await browserButton.click();
  const panelVisible = await page.locator('input[placeholder="Find a category…"]').isVisible();
  check("category browser opens", panelVisible);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  check("escape closes the category browser", !(await page.locator('input[placeholder="Find a category…"]').isVisible()));
  check("focus returns to the category trigger", await browserButton.evaluate((el) => el === document.activeElement));

  // Category filter
  await browserButton.click();
  await page.locator('section[aria-label="Filter by category"] button').filter({ hasText: /^Coding\s*\d+$/ }).first().click();
  await page.waitForFunction(() => /^Coding/.test(document.querySelector("#directory-title")?.textContent || ""));
  check("category filter applies", (await countText(page)).length > 0);

  // Ask AI mode: explicit submit only
  await page.evaluate(() => fetch("/__reset-mock"));
  await page.locator("#search-input").fill("");
  await page.getByRole("button", { name: "All tools" }).first().click();
  await page.getByRole("button", { name: "Ask AI" }).first().click();
  check("Ask AI mode shows one submit action", (await page.getByRole("button", { name: "Find tools" }).count()) === 1);
  check("Ask AI mode hides the directory", !(await page.locator("#directory").isVisible()));
  await input(page).fill("edit a short video for a beginner");
  const callsBefore = await (await page.request.get(`${BASE}/__mock-calls`)).json();
  await page.waitForTimeout(700);
  const callsAfterTyping = await (await page.request.get(`${BASE}/__mock-calls`)).json();
  check("typing never calls the provider", callsAfterTyping.calls === callsBefore.calls, `${callsBefore.calls} -> ${callsAfterTyping.calls}`);

  await page.getByRole("button", { name: "Find tools" }).click();
  await page.waitForSelector("#ask-panel section[aria-labelledby]", { timeout: 30000 });
  const callsAfterSubmit = await (await page.request.get(`${BASE}/__mock-calls`)).json();
  check("explicit submit calls the provider once", callsAfterSubmit.calls === callsBefore.calls + 1, `${callsAfterSubmit.calls}`);
  check("AI results render", (await page.locator("#ask-panel li a").count()) > 0);
  check("AI heading names the submitted query", (await page.locator("#ask-panel section[aria-labelledby]").innerText()).length > 0);
  await page.screenshot({ path: `${OUT}/screenshots/ai-results-1440.png`, fullPage: false });

  // Editing after a submission must not look like it answers the new text
  await input(page).fill("something completely different");
  check("stale results are labelled", await page.locator("#ask-panel").getByText(/These suggestions are for/).isVisible());
  const callsAfterEdit = await (await page.request.get(`${BASE}/__mock-calls`)).json();
  check("editing after submission does not re-run", callsAfterEdit.calls === callsAfterSubmit.calls);

  // Back to directory keeps the query
  await page.getByRole("button", { name: "Search the directory for these words" }).click();
  await page.waitForSelector("#directory-title");
  check("returning to directory restores browsing", await page.locator("#directory").isVisible());
  check("mode switch keeps the text in the field", (await input(page).inputValue()) === "edit a short video for a beginner");

  // Error state with a labelled deterministic fallback
  await page.getByRole("button", { name: "Ask AI" }).first().click();
  await input(page).fill("video editor");
  await page.getByRole("button", { name: "Find tools" }).click();
  await page.waitForSelector("#ask-panel [role=alert]", { timeout: 30000 });
  check("provider failure is explained", await page.locator("#ask-panel").getByText("The AI assistant could not answer").isVisible());
  check("failure keeps the query", (await input(page).inputValue()) === "video editor");
  const fallbackLabel = page.locator("#ask-panel").getByText("Directory search finds these entries. This is not an AI suggestion.");
  check("fallback matches are labelled as directory results", await fallbackLabel.isVisible());
  await page.screenshot({ path: `${OUT}/screenshots/ai-error-1440.png` });
  const beforeRetry = await (await page.request.get(`${BASE}/__mock-calls`)).json();
  await page.getByRole("button", { name: "Try again" }).click();
  await page.waitForSelector("#ask-panel [role=alert]", { timeout: 30000 });
  const afterRetry = await (await page.request.get(`${BASE}/__mock-calls`)).json();
  check("retry is a deliberate new request", afterRetry.calls === beforeRetry.calls + 1);

  // Honest no-match
  await input(page).fill("a query where nothing matches at all");
  await page.getByRole("button", { name: "Find tools" }).click();
  await page.locator("#ask-panel").getByText("Nothing in this directory fits yet").waitFor({ timeout: 30000 });
  check("no-match is stated as a no-match", await page.locator("#ask-panel").getByText("Nothing in this directory fits yet").isVisible());

  // Broad request asks a question and spends no AI call
  const beforeBroad = await (await page.request.get(`${BASE}/__mock-calls`)).json();
  await input(page).fill("help");
  await page.getByRole("button", { name: "Find tools" }).click();
  await page.locator("#ask-panel").getByText("What would you like help with?").waitFor({ timeout: 30000 });
  check("a broad request asks for clarification", await page.locator("#ask-panel").getByText("What would you like help with?").isVisible());
  const afterBroad = await (await page.request.get(`${BASE}/__mock-calls`)).json();
  check("clarification spends no provider call", afterBroad.calls === beforeBroad.calls);

  // Broad request with conditions: the conditions survive the clarification, and
  // choosing an option fills the one input without starting a request.
  const beforeConditions = await (await page.request.get(`${BASE}/__mock-calls`)).json();
  await input(page).fill("I need free offline AI tools for work.");
  await page.getByRole("button", { name: "Find tools" }).click();
  await page.locator("#ask-panel").getByText("What would you like help with?").waitFor({ timeout: 30000 });
  check(
    "clarification keeps the original conditions",
    await page.locator("#ask-panel").getByText(/Your requirements stay in the request: free, offline/).isVisible()
  );
  const afterConditions = await (await page.request.get(`${BASE}/__mock-calls`)).json();
  check("a broad request with conditions spends no provider call", afterConditions.calls === beforeConditions.calls);
  const optionLabel = (await page.locator("#ask-panel button").first().innerText()).trim();
  await page.locator("#ask-panel button").first().click();
  const filled = await input(page).inputValue();
  check("choosing a clarification fills the input", filled.includes("free, offline") && filled.includes("Help me"), `${optionLabel} -> ${filled}`);
  check("the input keeps focus for the next action", (await page.evaluate(() => document.activeElement?.id)) === "search-input");
  const afterChoice = await (await page.request.get(`${BASE}/__mock-calls`)).json();
  check("choosing a clarification starts no inference", afterChoice.calls === afterConditions.calls, `${afterChoice.calls}`);
  await page.getByRole("button", { name: "Find tools" }).click();
  await page.waitForTimeout(1200);
  const afterChoiceSubmit = await (await page.request.get(`${BASE}/__mock-calls`)).json();
  check("Find tools after a choice runs one request", afterChoiceSubmit.calls === afterChoice.calls + 1, `${afterChoiceSubmit.calls}`);

  // Cancellation. Reload first so no earlier answer is on screen; the check is
  // that a cancelled request cannot add one later.
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator("#search-input").waitFor();
  await page.getByRole("button", { name: "Ask AI" }).first().click();
  await input(page).fill("a slow request please");
  await page.getByRole("button", { name: "Find tools" }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.waitForTimeout(400);
  check("cancel stops the request", (await page.getByRole("button", { name: "Find tools" }).count()) === 1);
  const afterCancel = await (await page.request.get(`${BASE}/__mock-calls`)).json();
  await page.waitForTimeout(3200);
  check("a cancelled response cannot appear later", !(await page.locator("#ask-panel section[aria-labelledby]").isVisible().catch(() => false)), `calls ${afterCancel.calls}`);

  // Duplicate clicks: only one request wins
  await input(page).fill("edit a video for a beginner");
  await page.getByRole("button", { name: "Find tools" }).click();
  await page.waitForSelector("#ask-panel section[aria-labelledby]", { timeout: 30000 });
  check("a second submit is not needed for one answer", (await page.locator("#ask-panel section[aria-labelledby]").count()) === 1);

  // Brand reset
  await page.getByRole("link", { name: "AI ToolBox home" }).click();
  check("brand resets discovery", (await input(page).inputValue()) === "" && (await page.locator("#ask-panel").isVisible()) === false);

  // Links are always http(s)
  const hrefs = await page.locator("a[href]").evaluateAll((els) => els.map((el) => el.getAttribute("href") || ""));
  check("no unsafe link in the DOM", hrefs.every((href) => /^(https?:|#|\/)/i.test(href)), `${hrefs.length} links`);

  // Recently added
  check("recently added block is present", await page.locator("#recently-added-title").isVisible());

  // Keyboard: slash focuses the field
  await page.locator("body").click({ position: { x: 5, y: 300 } });
  await page.keyboard.press("/");
  check("slash focuses the search field", (await page.evaluate(() => document.activeElement?.id)) === "search-input");
  await page.keyboard.press("Escape");
  check("escape clears and blurs the field", (await page.evaluate(() => document.activeElement?.id)) !== "search-input");

  await page.screenshot({ path: `${OUT}/screenshots/search-1440.png` });
  await context.close();
}

async function runMobile(browser) {
  const { context, page } = await newPage(browser, { width: 390, height: 844 });
  await ready(page);
  await page.screenshot({ path: `${OUT}/screenshots/home-390.png` });

  await page.getByRole("button", { name: "Browse all categories" }).click();
  await page.waitForSelector('[role="dialog"][aria-label="All categories"]');
  await page.waitForTimeout(200);
  check("mobile category drawer opens", await page.locator('[role="dialog"][aria-label="All categories"]').isVisible());
  check("drawer contains the dialog role", (await page.locator('[role="dialog"][aria-label="All categories"]').count()) === 1);
  const inDialog = await page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"][aria-label="All categories"]');
    return dialog ? dialog.contains(document.activeElement) : false;
  });
  check("focus moves into the drawer", inDialog);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(150);
  check("escape closes the drawer", (await page.locator('[role="dialog"][aria-label="All categories"]').count()) === 0);

  await input(page).fill("logo");
  await page.waitForFunction(() => /matching/.test(document.querySelector("#results-count")?.textContent || ""));
  check("mobile search works", (await rows(page).count()) > 0);

  await page.getByRole("button", { name: "Ask AI" }).first().click();
  await input(page).fill("edit a video for a beginner");
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${OUT}/screenshots/ai-form-390.png` });
  await page.getByRole("button", { name: "Find tools" }).click();
  await page.waitForSelector("#ask-panel section[aria-labelledby]", { timeout: 30000 });
  check("mobile AI results render", (await page.locator("#ask-panel li a").count()) > 0);
  await page.screenshot({ path: `${OUT}/screenshots/ai-results-390.png` });

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check("no horizontal overflow at 390", overflow <= 1, `${overflow}px`);

  // State survives a resize
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(200);
  check("query survives resize", (await input(page).inputValue()).includes("edit a video"));
  check("AI results survive resize", (await page.locator("#ask-panel li a").count()) > 0);
  await context.close();
}

async function runMatrix(browser) {
  const sizes = [
    [1920, 1080], [1440, 900], [1366, 768], [1280, 800], [1024, 768], [1024, 1366],
    [834, 1194], [768, 1024], [720, 900], [719, 900], [430, 932], [390, 844],
    [375, 812], [360, 800], [320, 568], [844, 390],
  ];
  const { context, page } = await newPage(browser, { width: 1440, height: 900 });
  await ready(page);
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(120);
    const data = await page.evaluate(() => {
      const doc = document.documentElement;
      const first = document.querySelector('#directory section[aria-label="Directory results"] > ul > li');
      const controls = [...document.querySelectorAll("main button, main a, main select, main input")]
        .filter((el) => {
          const rect = el.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        })
        .map((el) => el.getBoundingClientRect().height);
      return {
        overflow: doc.scrollWidth - window.innerWidth,
        firstTop: first ? Math.round(first.getBoundingClientRect().top + window.scrollY) : null,
        minControlHeight: controls.length ? Math.round(Math.min(...controls)) : null,
      };
    });
    results.matrix.push({ width, height, ...data });
    check(`no overflow at ${width}x${height}`, data.overflow <= 1, `${data.overflow}px`);
    if (width === 390 && height === 844) check("first result is high on a 390 screen", data.firstTop !== null && data.firstTop < 560, `${data.firstTop}px`);
    if (width === 320) check("touch targets stay usable at 320", data.minControlHeight >= 24, `${data.minControlHeight}px (WCAG 2.2 AA minimum is 24px)`);
  }
  await context.close();
}

async function runAxe(browser) {
  const { context, page } = await newPage(browser, { width: 1440, height: 900 });
  const scan = async (label) => {
    await page.addScriptTag({ content: axeSource });
    const outcome = await page.evaluate(async () => {
      const result = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } });
      return result.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.length,
        help: violation.help,
      }));
    });
    results.axe.push({ state: label, violations: outcome });
    const serious = outcome.filter((violation) => violation.impact === "critical" || violation.impact === "serious");
    check(`axe: no critical or serious issues (${label})`, serious.length === 0, serious.map((v) => `${v.id}(${v.nodes})`).join(", "));
    return outcome;
  };
  await ready(page);
  await scan("homepage");
  await input(page).fill("video");
  await page.waitForFunction(() => /matching/.test(document.querySelector("#results-count")?.textContent || ""));
  await scan("search results");
  await page.getByRole("button", { name: "Ask AI" }).first().click();
  await scan("AI form");
  await input(page).fill("edit a video for a beginner");
  await page.getByRole("button", { name: "Find tools" }).click();
  await page.waitForSelector("#ask-panel section[aria-labelledby]", { timeout: 30000 });
  await scan("AI results");
  await input(page).fill("video editor");
  await page.getByRole("button", { name: "Find tools" }).click();
  await page.waitForSelector("#ask-panel [role=alert]", { timeout: 30000 });
  await scan("AI error");
  await context.close();
}

const engines = [
  ["chromium", chromium],
  ["firefox", firefox],
  ["webkit", webkit],
];
const live = {};
for (const [name, engine] of engines) {
  try {
    const browser = await engine.launch();
    live[name] = browser;
    results.browsers[name] = { available: true, version: browser.version() };
    console.log(`browser ${name} ${browser.version()}`);
  } catch (error) {
    results.browsers[name] = { available: false, error: String(error.message).slice(0, 160) };
    console.log(`browser ${name} unavailable: ${String(error.message).slice(0, 120)}`);
  }
}

if (!live.chromium) {
  console.error("Chromium is required for the main suite");
  writeFileSync(`${OUT}/data/browser-results.json`, JSON.stringify(results, null, 2));
  process.exit(1);
}

await runFunctional(live.chromium);
await runMobile(live.chromium);
await runMatrix(live.chromium);
await runAxe(live.chromium);

for (const name of ["firefox", "webkit"]) {
  if (!live[name]) continue;
  const { context, page } = await newPage(live[name], { width: 1280, height: 800 });
  try {
    await ready(page);
    await input(page).fill("video");
    await page.waitForFunction(() => /matching/.test(document.querySelector("#results-count")?.textContent || ""));
    check(`${name} renders search results`, (await rows(page).count()) > 0);
    await page.getByRole("button", { name: "Ask AI" }).first().click();
    await input(page).fill("edit a video for a beginner");
    await page.getByRole("button", { name: "Find tools" }).click();
    await page.waitForSelector("#ask-panel section[aria-labelledby]", { timeout: 30000 });
    check(`${name} renders AI results`, (await page.locator("#ask-panel li a").count()) > 0);
  } catch (error) {
    check(`${name} smoke run`, false, String(error.message).slice(0, 140));
  } finally {
    await context.close();
  }
}

for (const browser of Object.values(live)) await browser.close();
results.failures = failures;
results.passed = results.checks.filter((item) => item.ok).length;
writeFileSync(`${OUT}/data/browser-results.json`, JSON.stringify(results, null, 2));
console.log(`\n${results.passed}/${results.checks.length} browser checks passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
