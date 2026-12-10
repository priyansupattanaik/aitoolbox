/**
 * Retrieval comparison for Ask AI. No provider calls.
 *
 * Baseline: compact full catalog (all eligible entries, short descriptions).
 * Alternative: query-aware shortlist with richer descriptions.
 *
 * Relevance labels are description predicates over the real catalog. They are
 * deterministic, reviewable and small; they are not a claim of complete
 * relevance judgement.
 *
 * Run: node scripts/retrieval-eval.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { buildCompactCatalog, buildQueryAwareCatalog, buildTieredCatalog, prepareRecommendationContext, selectEligible } from "../src/shared/recommendCore.js";

const snapshotPath = process.env.TEMP.replace(/\\/g, "/") + "/aitoolbox-catalog.json";
const { tools } = JSON.parse(readFileSync(snapshotPath, "utf8"));
const byId = new Map(tools.map((tool) => [tool.id, tool]));
const eligible = selectEligible(tools);

const CASES = [
  { id: "background-removal", query: "Remove the background from a photo", label: /background/i, extra: /remov|cut ?out|erase|transparent/i },
  { id: "video-edit-youtube", query: "Edit a video for YouTube", label: /video/i, extra: /edit|editor|trim|cut|caption|subtitle/i },
  { id: "local-llm", query: "Run a language model locally on my laptop", label: /local|on-device|offline|self-host/i, extra: /\bllm|language model|model/i },
  { id: "pdf-summary", query: "Summarize a long PDF", label: /pdf/i, extra: /summar|chat|question|extract/i },
  { id: "logo", query: "Generate a logo for my app", label: /logo/i },
  { id: "transcribe", query: "Transcribe a meeting recording", label: /transcri|speech to text|speech-to-text/i },
  { id: "avatar-video", query: "Make a talking avatar video", label: /avatar|talking head|talking photo/i },
  { id: "browser-agent", query: "AI agent to automate browser tasks", label: /browser/i, extra: /agent|automat/i },
  { id: "open-image-gen", query: "Free open source image generator", label: /image/i, extra: /generat|open[- ]source|stable diffusion|diffusion/i },
  { id: "tts", query: "Text to speech for my app", label: /text[- ]to[- ]speech|\btts\b|voice/i },
  { id: "code-review", query: "Code review agent for pull requests", label: /code review|pull request|review/i },
  { id: "rag-vector", query: "Vector database for RAG", label: /vector (?:database|store|db|search)|rag\b|embeddings?/i },
  { id: "hindi-video", query: "मुझे वीडियो एडिट करने वाला टूल चाहिए", label: /video/i, extra: /edit|editor/i, lang: "hi" },
  { id: "hinglish-image", query: "Mujhe image ka background remove karna hai", label: /image|photo/i, extra: /background|remov/i, lang: "hinglish" },
  { id: "odia-video", query: "ମୋତେ ଭିଡିଓ ଏଡିଟ କରିବା ପାଇଁ ଟୁଲ ଦରକାର", label: /video/i, extra: /edit|editor/i, lang: "or" },
];

function relevantIds(testCase) {
  return tools
    .filter((tool) => {
      const text = `${tool.name} ${tool.description}`;
      if (!testCase.label.test(text)) return false;
      if (testCase.extra && !testCase.extra.test(text)) return false;
      return true;
    })
    .map((tool) => tool.id);
}

const plan = [
  { name: "baseline-full", build: (query) => buildCompactCatalog(eligible, query) },
  { name: "tiered-full", build: (query) => buildTieredCatalog(eligible, query) },
  { name: "tiered-budget-36500", build: (query) => buildTieredCatalog(eligible, query, { maxChars: 36500 }) },
  { name: "shortlist-40", build: (query) => buildQueryAwareCatalog(eligible, query, { limit: 40 }) },
  { name: "shortlist-80", build: (query) => buildQueryAwareCatalog(eligible, query, { limit: 80 }) },
  { name: "shortlist-120", build: (query) => buildQueryAwareCatalog(eligible, query, { limit: 120 }) },
  { name: "constraint-tiered", build: (query) => {
    const prepared = prepareRecommendationContext(tools, query);
    if (!prepared.catalog) return { text: "", included: 0, total: eligible.length, candidates: [], strategy: prepared.outcome };
    return prepared.catalog;
  } },
];

const rows = [];
for (const testCase of CASES) {
  const labels = relevantIds(testCase);
  const labelSet = new Set(labels);
  for (const option of plan) {
    const started = performance.now();
    const built = option.build(testCase.query);
    const ms = performance.now() - started;
    const included = new Set(built.candidates.map((tool) => tool.id));
    const hit = labels.filter((id) => included.has(id));
    const fullDescriptions = built.candidates.filter((tool) => byId.get(tool.id) && tool.description.length >= Math.min(180, (byId.get(tool.id).description || "").length)).length;
    rows.push({
      case: testCase.id,
      lang: testCase.lang || "en",
      query: testCase.query,
      option: option.name,
      strategy: built.strategy || "baseline",
      labels: labels.length,
      recall: labels.length ? Number((hit.length / labels.length).toFixed(3)) : null,
      missed: labels.filter((id) => !included.has(id)).slice(0, 6),
      candidates: built.included,
      eligible: built.total,
      contextChars: built.text.length,
      fullDescriptions,
      buildMs: Number(ms.toFixed(1)),
      labelsInCatalog: labels.slice(0, 8),
      labelSetSize: labelSet.size,
    });
  }
}

const summary = {};
for (const option of plan) {
  const subset = rows.filter((row) => row.option === option.name);
  const withLabels = subset.filter((row) => row.labels > 0);
  summary[option.name] = {
    cases: subset.length,
    meanRecall: Number((withLabels.reduce((sum, row) => sum + row.recall, 0) / Math.max(1, withLabels.length)).toFixed(3)),
    minRecall: withLabels.length ? Math.min(...withLabels.map((row) => row.recall)) : null,
    zeroRecallCases: withLabels.filter((row) => row.recall === 0).map((row) => row.case),
    meanContextChars: Math.round(subset.reduce((sum, row) => sum + row.contextChars, 0) / subset.length),
    maxContextChars: Math.max(...subset.map((row) => row.contextChars)),
    meanCandidates: Math.round(subset.reduce((sum, row) => sum + row.candidates, 0) / subset.length),
    meanBuildMs: Number((subset.reduce((sum, row) => sum + row.buildMs, 0) / subset.length).toFixed(2)),
  };
}

const outPath = process.env.RETRIEVAL_OUT || "artifacts/final-ux-ai-closure/data/retrieval-eval.json";
mkdirSync(outPath.slice(0, outPath.lastIndexOf("/")), { recursive: true });
writeFileSync(
  outPath,
  JSON.stringify({ at: new Date().toISOString(), catalogTools: tools.length, eligible: eligible.length, summary, rows }, null, 2)
);
console.log(JSON.stringify({ catalogTools: tools.length, eligible: eligible.length, summary }, null, 2));
for (const row of rows) {
  console.log(`${row.case}\t${row.option}\trecall=${row.recall}\tcand=${row.candidates}\tchars=${row.contextChars}${row.missed.length ? `\tmissed=${row.missed.join(",")}` : ""}`);
}
