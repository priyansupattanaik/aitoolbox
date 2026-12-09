/**
 * Frozen held-out evaluation. Spends NVIDIA quota. Does not overwrite older evidence.
 * node scripts/live-eval-closure.mjs diagnostic
 * node scripts/live-eval-closure.mjs heldout
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import handler, { resetRecommendStateForTests } from "../netlify/functions/recommend.mjs";
import { loadCatalogFromSheet, sheetConfigFromEnv } from "../src/shared/catalogCore.js";
import { DEFAULT_NIM_MODEL, requiredConstraints, catalogHasConstraintSupport } from "../src/shared/recommendCore.js";

try {
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
} catch {
  console.error("no .env file");
  process.exit(1);
}

const phase = process.argv[2] || "heldout";
const HELD_OUT = [
  { id: "beginner-image", lang: "en", query: "Help me create an image from a text description", expect: "image tools, or an honest empty list" },
  { id: "beginner-video", lang: "en", query: "I need a simple video editor for a school project", expect: "video editing tools" },
  { id: "technical-local", lang: "en", query: "Run a language model locally on my laptop", expect: "local execution evidence only" },
  { id: "multi-constraint", lang: "en", query: "Free and open source image generator", expect: "entries whose descriptions support free and open source" },
  { id: "negated-intent", lang: "en", query: "Not a video generator, I need a video editor", expect: "editors rather than generators, or an honest empty list" },
  { id: "hindi", lang: "hi", query: "मुझे वीडियो एडिट करने वाला टूल चाहिए", expect: "video editing intent" },
  { id: "spanish", lang: "es", query: "Quiero un editor de video", expect: "video editor intent" },
  { id: "ambiguous", lang: "en", query: "I need AI for work", expect: "plausible work tools, not a crash" },
  { id: "known-resource", lang: "en", query: "I am looking for Remotion", expect: "the catalog entry Remotion when it is relevant" },
  { id: "no-match", lang: "en", query: "Breed quantum dragons for my goldfish aquarium", expect: "empty picks after a successful evaluation" },
];
const CASES = phase === "diagnostic"
  ? [{ id: "diagnostic-json-schema", lang: "en", query: "Help me edit a video", expect: "structured JSON from the documented response_format" }]
  : HELD_OUT;

const catalog = await loadCatalogFromSheet(sheetConfigFromEnv(process.env));
const tools = [];
for (const group of catalog.groups) {
  for (const tool of group.tools) tools.push({ ...tool, categoryName: group.category.name, category: group.category.id });
}
console.log(`snapshot ${tools.length} tools, model ${process.env.NIM_MODEL || DEFAULT_NIM_MODEL}, phase ${phase}, cases ${CASES.length}`);

const results = [];
for (const testCase of CASES) {
  resetRecommendStateForTests();
  const required = requiredConstraints(testCase.query);
  const supported = catalogHasConstraintSupport(testCase.query, tools);
  const events = [];
  const previousInfo = console.info;
  console.info = (...args) => {
    for (const arg of args) {
      if (typeof arg === "string" && arg.includes("\"event\":\"recommend\"")) {
        try { events.push(JSON.parse(arg)); } catch { /* keep going */ }
      }
    }
    previousInfo(...args);
  };
  const started = Date.now();
  let response;
  try {
    response = await handler(
      new Request("http://127.0.0.1/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: testCase.query }),
      }),
      { ip: `closure-${phase}-${testCase.id}`, tools }
    );
  } finally {
    console.info = previousInfo;
  }
  const body = await response.json();
  const event = events.filter((entry) => entry?.event === "recommend").at(-1) || null;
  const picks = (body.picks || []).map((pick) => {
    const tool = tools.find((entry) => entry.id === pick.id);
    return {
      id: pick.id,
      inCatalog: Boolean(tool),
      name: tool?.name || null,
      category: tool?.categoryName || null,
      description: tool?.description || null,
      reason: pick.reason,
    };
  });
  const row = {
    ...testCase,
    required,
    catalogSupport: supported,
    upstream: event?.provider === "not-called" ? "not-called" : event ? "called" : "unrecorded",
    status: response.status,
    ms: Date.now() - started,
    pickCount: picks.length,
    picks,
    error: body.error || null,
    provider: event?.provider || null,
    outcome: event?.outcome || null,
    contextChars: event?.contextChars ?? null,
    strategy: event?.strategy || null,
    candidates: event?.candidates ?? null,
    promptTokens: event?.promptTokens ?? null,
    completionTokens: event?.completionTokens ?? null,
    providerStatus: event?.status ?? null,
  };
  results.push(row);
  console.log(`${testCase.id}: HTTP ${response.status} picks ${picks.length} ${row.ms}ms support=${supported}`);
  if (testCase !== CASES[CASES.length - 1]) await new Promise((resolve) => setTimeout(resolve, 8000));
}

mkdirSync("artifacts/final-ux-ai-closure/data", { recursive: true });
const file = `artifacts/final-ux-ai-closure/data/live-${phase}.json`;
writeFileSync(file, JSON.stringify({
  at: new Date().toISOString(),
  phase,
  model: process.env.NIM_MODEL || DEFAULT_NIM_MODEL,
  promptVersion: "2026-12-09-closure-v4",
  calls: results.length,
  results,
}, null, 2));
console.log(`wrote ${file}`);
