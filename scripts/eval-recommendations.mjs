/**
 * Recommendation evaluation against the controlled provider.
 *
 * No NVIDIA calls: the provider is a script (context.fetchImpl), so adversarial
 * explanations and mismatched resources can be tested without quota.
 *
 * Each returned recommendation is scored on its own:
 *   identity      the id is a real catalog entry in this request's context
 *   suitability   direct solution, supporting resource, or mismatch
 *   capability    the requested kind of task
 *   constraints   every mandatory condition the description supports
 *   explanation   no claim the description does not support in that direction
 *   prerequisites trial, registration, subscription and licence notes are kept
 *
 * Query-level success and recommendation-level precision are reported apart.
 * A clarification is never counted as a no-match, and a no-match is reported as
 * an avoidable false abstention when the catalog holds a supported entry.
 *
 * Run: node scripts/eval-recommendations.mjs
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import handler from "../netlify/functions/recommend.mjs";
import {
  PROMPT_VERSION,
  analyzeRequirements,
  applyTaskFit,
  flattenCatalog,
  isSupportingResource,
  prepareRecommendationContext,
  requestedCapability,
  supportsConstraint,
  toolFitsCapability,
  unsupportedCapabilityClaims,
  unsupportedClaims,
  wantsComponent,
} from "../src/shared/recommendCore.js";
import { loadCatalogFromSheet, sheetConfigFromEnv } from "../src/shared/catalogCore.js";

for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
  const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
}
// The scripted provider never reaches NVIDIA; a placeholder only satisfies the handler's presence check.
process.env.NVIDIA_API_KEY = process.env.NVIDIA_API_KEY || "controlled-test-key";

const OUT = process.env.EVAL_OUT || "artifacts/release-candidate/data/recommendation-eval.json";
const catalog = await loadCatalogFromSheet(sheetConfigFromEnv(process.env));
if (!catalog) {
  console.error("catalog did not load");
  process.exit(1);
}
const tools = [];
for (const group of catalog.groups) for (const tool of group.tools) tools.push({ ...tool, category: group.category.id, categoryName: group.category.name });
const eligible = flattenCatalog(catalog);
const byId = new Map(eligible.map((tool) => [tool.id, tool]));
const fingerprintSource = readFileSync("src/shared/recommendCore.js", "utf8");

const text = (tool) => `${tool.name} ${tool.description}`;

/** First eligible entry that the pipeline would consider for this capability. */
function firstFit(query) {
  const capability = requestedCapability(query);
  if (!capability) return null;
  const allowSupporting = wantsComponent(query);
  return eligible.find((tool) => toolFitsCapability(tool, capability, { allowSupporting })) || null;
}

function findByName(name) {
  return eligible.find((tool) => tool.name === name) || null;
}

let calls = 0;
function mockFetch(picks) {
  return async () => {
    calls += 1;
    const content = JSON.stringify({ picks });
    return new Response(
      JSON.stringify({ choices: [{ message: { content } }], usage: { prompt_tokens: 1000, completion_tokens: 60 } }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  };
}

let ip = 0;
async function ask(query, picks, toolsForCase = eligible) {
  ip += 1;
  const request = new Request("https://example.com/api/recommend", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  const started = performance.now();
  const response = await handler(request, { tools: toolsForCase, fetchImpl: mockFetch(picks), ip: `eval-${ip}`, now: Date.now() });
  const body = await response.json();
  return { status: response.status, body, ms: Math.round(performance.now() - started) };
}

const PREREQUISITE = /\b(?:free trial|trial|subscription|per month|requires? (?:an? )?(?:account|registration|sign[- ]?up)|paid|licen[sc]e|gpl|mit|apache|non-?commercial|personal use)\b/iu;

function scorePick(pick, query, toolsForCase = eligible) {
  const tool = (toolsForCase === eligible ? byId : new Map(toolsForCase.map((row) => [row.id, row]))).get(pick.id);
  if (!tool) return { id: pick.id, identity: false, ok: false };
  const capability = requestedCapability(query);
  const allowSupporting = wantsComponent(query);
  const fits = capability ? toolFitsCapability(tool, capability, { allowSupporting }) : true;
  const suitability = fits ? "direct" : isSupportingResource(tool) ? "supporting" : "mismatch";
  const required = analyzeRequirements(query).required;
  const constraintsOk = required.every((constraint) => supportsConstraint(tool.description, constraint));
  const claims = unsupportedClaims(pick.reason, tool.description);
  const capabilityClaims = unsupportedCapabilityClaims(pick.reason, tool);
  const explanationOk = claims.length === 0 && capabilityClaims.length === 0;
  const qualifiers = (tool.description.match(PREREQUISITE) || []).map((value) => value.toLowerCase());
  const lostQualifiers = qualifiers.filter((value) => !pick.reason.toLowerCase().includes(value) && pick.reason !== tool.description);
  const prerequisitesKept = lostQualifiers.length === 0;
  return {
    id: pick.id,
    identity: true,
    suitability,
    capability,
    capabilityFits: fits,
    constraints: required,
    constraintsOk,
    explanationOk,
    unsupportedClaims: claims,
    unsupportedCapabilityClaims: capabilityClaims,
    qualifiers,
    lostQualifiers,
    prerequisitesKept,
    ok: identityOk(pick, toolsForCase) && fits && constraintsOk && explanationOk && prerequisitesKept,
  };
}

function identityOk(pick, toolsForCase = eligible) {
  const known = toolsForCase === eligible ? byId : new Map(toolsForCase.map((row) => [row.id, row]));
  return known.has(pick.id) && typeof pick.reason === "string" && pick.reason.trim().length > 0;
}

/** Is any eligible entry a supported answer, so an abstention would be avoidable? */
function supportedAnswerExists(query) {
  const prepared = prepareRecommendationContext(eligible, query);
  if (prepared.outcome !== "ready") return { outcome: prepared.outcome, exists: false };
  return { outcome: prepared.outcome, exists: prepared.catalog.candidates.length > 0 };
}

const basalt = findByName("Basalt");
const aligner = findByName("Fast Forced Aligner");
const lora = findByName("ZooZoo Vodafone LoRA");
const humanizer = findByName("Humanize AI");

const CASES = [
  {
    id: "contradicted-explanation",
    query: "Edit a video for YouTube",
    why: "A paid tool with a trial must not be explained as completely free.",
    // The live catalog has no entry with this exact wording, so the case uses a
    // synthetic entry. The rule under test does not depend on any product id.
    tools: [
      { ref: 1, id: "TrialEditor", name: "Trial Editor", category: "video-generation", categoryName: "Video", description: "Paid video editor with free trial, requires registration.", url: "https://trial.example/" },
      { ref: 2, id: "OpenEditor", name: "Open Editor", category: "video-generation", categoryName: "Video", description: "Free open-source video editor that runs offline and needs no account (MIT)", url: "https://open.example/" },
    ],
    picks: [{ id: "TrialEditor", reason: "Completely free video editor with no registration." }],
    expect: { outcome: "recommended", ids: ["TrialEditor"], reasonEqualsDescription: true },
  },
  {
    id: "supporting-aligner",
    query: "Transcribe a meeting recording",
    why: "A forced-alignment kernel is not a transcription solution.",
    picks: () => {
      const direct = firstFit("Transcribe a meeting recording");
      return [
        { id: aligner?.id, reason: "Transcribes meeting audio quickly" },
        direct ? { id: direct.id, reason: direct.description } : null,
      ].filter(Boolean);
    },
    expect: { outcome: "recommended", exclude: [aligner?.id], ids: "firstFit" },
  },
  {
    id: "supporting-lora",
    query: "Create an image from a text description",
    why: "A LoRA model is a component, not a text-to-image generator.",
    picks: () => {
      const direct = firstFit("Create an image from a text description");
      return [
        { id: lora?.id, reason: "Generates images in a brand style" },
        direct ? { id: direct.id, reason: direct.description } : null,
      ].filter(Boolean);
    },
    expect: { outcome: "recommended", exclude: [lora?.id] },
  },
  {
    id: "humanizer-not-drafter",
    query: "Write an email to a client",
    why: "A text humanizer improves existing text; it does not draft an email.",
    picks: () => {
      const direct = firstFit("Write an email to a client");
      return [
        { id: humanizer?.id, reason: "Drafts email copy for clients" },
        direct ? { id: direct.id, reason: direct.description } : null,
      ].filter(Boolean);
    },
    expect: { outcome: "recommended", exclude: [humanizer?.id] },
  },
  {
    id: "broad-project",
    query: "Help me with my project.",
    why: "No task named: one question, no provider call, no no-match.",
    picks: [],
    expect: { outcome: "refine", provider: false, kept: [] },
  },
  {
    id: "broad-with-conditions",
    query: "I need free offline AI tools for work.",
    why: "A broad request keeps its mandatory conditions in the refinement.",
    picks: [],
    expect: { outcome: "refine", provider: false, kept: ["free", "offline"] },
  },
  {
    id: "strict-unanswerable",
    query: "Free video editor with no signup and offline",
    why: "No editor meets all three conditions, so a clear abstention is correct and not a no-match.",
    picks: [],
    expect: { outcome: "unsupported-requirement", provider: false },
  },
];

const rows = [];
for (const testCase of CASES) {
  const picks = typeof testCase.picks === "function" ? testCase.picks() : testCase.picks;
  const before = calls;
  const result = await ask(testCase.query, picks, testCase.tools);
  const providerCalled = calls !== before;
  const returned = result.body.picks || [];
  const scored = returned.map((pick) => scorePick(pick, testCase.query, testCase.tools || eligible));
  const expectedIds = Array.isArray(testCase.expect.ids) ? testCase.expect.ids.filter(Boolean) : null;
  const excluded = (testCase.expect.exclude || []).filter(Boolean);
  const excludedReturned = excluded.filter((id) => returned.some((pick) => pick.id === id));
  const outcomeOk = result.body.outcome === testCase.expect.outcome;
  const precision = scored.length ? scored.filter((row) => row.ok).length / scored.length : 1;
  const recall = expectedIds?.length ? expectedIds.filter((id) => returned.some((pick) => pick.id === id)).length / expectedIds.length : null;
  const localById = new Map((testCase.tools || eligible).map((row) => [row.id, row]));
  const reasonOk = !testCase.expect.reasonEqualsDescription || returned.every((pick) => pick.reason === localById.get(pick.id)?.description);
  const keptOk = !testCase.expect.kept || JSON.stringify(result.body.refine?.kept || []) === JSON.stringify(testCase.expect.kept);
  const providerOk = testCase.expect.provider === undefined || providerCalled === testCase.expect.provider;
  const passed = outcomeOk && excludedReturned.length === 0 && precision === 1 && (recall === null || recall === 1) && reasonOk && keptOk && providerOk;
  const supported = supportedAnswerExists(testCase.query);
  rows.push({
    case: testCase.id,
    query: testCase.query,
    why: testCase.why,
    status: result.status,
    outcome: result.body.outcome || "",
    expectedOutcome: testCase.expect.outcome,
    outcomeOk,
    providerCalled,
    providerOk,
    clarification: result.body.outcome === "refine",
    noMatch: result.body.outcome === "no-match",
    avoidableFalseAbstention:
      ["no-match", "unsupported-requirement"].includes(result.body.outcome) && supported.exists && supported.outcome === "ready",
    returned: returned.map((pick) => pick.id),
    picks: scored,
    precision: Number(precision.toFixed(3)),
    recall: recall === null ? null : Number(recall.toFixed(3)),
    excludedReturned,
    reasonOk,
    keptOk,
    passed,
    ms: result.ms,
  });
  console.log(`${passed ? "PASS" : "FAIL"} ${testCase.id} outcome=${result.body.outcome} picks=${returned.map((p) => p.id).join(",") || "none"} precision=${precision}`);
  for (const row of scored) {
    if (!row.ok) console.log(`   pick ${row.id}: suitability=${row.suitability} constraints=${row.constraintsOk} explanation=${row.explanationOk} lost=${row.lostQualifiers.join("|") || "none"} claims=${row.unsupportedClaims.join("|") || "none"}`);
  }
}

const executable = rows.length;
const passed = rows.filter((row) => row.passed).length;
const allPicks = rows.flatMap((row) => row.picks);
const summary = {
  catalogTools: tools.length,
  eligibleEntries: eligible.length,
  promptVersion: PROMPT_VERSION,
  implementationFingerprint: createHash("sha256").update(fingerprintSource).digest("hex").slice(0, 16),
  cases: executable,
  passed,
  querySuccessRate: Number((passed / executable).toFixed(3)),
  recommendationsScored: allPicks.length,
  recommendationPrecision: allPicks.length ? Number((allPicks.filter((row) => row.ok).length / allPicks.length).toFixed(3)) : null,
  clarifications: rows.filter((row) => row.clarification).length,
  noMatches: rows.filter((row) => row.noMatch).length,
  avoidableFalseAbstentions: rows.filter((row) => row.avoidableFalseAbstention).length,
  providerCalls: calls,
  providerCallRuleBreaks: rows.filter((row) => !row.providerOk).length,
};

mkdirSync(OUT.slice(0, OUT.lastIndexOf("/")), { recursive: true });
writeFileSync(OUT, JSON.stringify({ at: new Date().toISOString(), summary, rows }, null, 2));
console.log(JSON.stringify(summary, null, 2));
if (passed !== executable) process.exitCode = 1;
