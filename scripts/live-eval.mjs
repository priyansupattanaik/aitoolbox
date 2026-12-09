/**
 * One-off live evaluation of the real /api/recommend handler.
 * Not part of `npm test`: it spends upstream NVIDIA quota.
 * Run with: node scripts/live-eval.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import handler from "../netlify/functions/recommend.mjs";
import { loadCatalogFromSheet, sheetConfigFromEnv } from "../src/shared/catalogCore.js";

// Read local .env without printing any value.
try {
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
} catch {
  console.error("no .env file");
}

// Round 2: only the three queries that failed grounding in round 1, after the
// ref/id resolution fix. Total live budget stays at 9 of 12 calls.
const CASES = [
  { id: "technical-local", lang: "en", query: "Run a language model locally on my laptop", class: "technical" },
  { id: "multilingual-hindi", lang: "hi", query: "मुझे वीडियो एडिट करने वाला टूल चाहिए", class: "multilingual" },
  { id: "constraint-free", lang: "en", query: "A completely free AI image generator with no signup", class: "constraint" },
];

const catalog = await loadCatalogFromSheet(sheetConfigFromEnv(process.env));
const byId = new Map();
for (const group of catalog.groups) {
  for (const tool of group.tools) byId.set(tool.id, { ...tool, categoryName: group.category.name });
}
console.log(`snapshot: ${byId.size} tools, ${catalog.groups.length} categories`);

const results = [];
for (const testCase of CASES) {
  const started = Date.now();
  const response = await handler(
    new Request("http://127.0.0.1/api/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: testCase.query }),
    }),
    { ip: "127.0.0.1-live-eval" }
  );
  const body = await response.json();
  const picks = (body.picks || []).map((pick) => {
    const tool = byId.get(pick.id);
    return {
      id: pick.id,
      inCatalog: Boolean(tool),
      name: tool?.name || null,
      category: tool?.categoryName || null,
      description: tool?.description || null,
      reason: pick.reason,
    };
  });
  results.push({
    ...testCase,
    status: response.status,
    ms: Date.now() - started,
    pickCount: picks.length,
    picks,
    rawError: body.error || null,
  });
  console.log(`${testCase.id}: ${response.status} ${picks.length} picks in ${Date.now() - started}ms`);
  await new Promise((resolve) => setTimeout(resolve, 9000));
}

writeFileSync("artifacts/mass-market-ux-ai-refinement/evidence/ai-live-results-round2.json", JSON.stringify({ at: new Date().toISOString(), model: process.env.NIM_MODEL || "default", calls: results.length, results }, null, 2));
console.log("written artifacts/mass-market-ux-ai-refinement/evidence/ai-live-results.json");
