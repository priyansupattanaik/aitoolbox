import { loadCatalogFromSheet, sheetConfigFromEnv } from "../../src/shared/catalogCore.js";
import {
  DEFAULT_NIM_MODEL,
  PROMPT_VERSION,
  analyzeRequirements,
  applyRequestConstraints,
  applyTaskFit,
  buildMessages,
  callNim,
  createRateLimiter,
  flattenCatalog,
  normalizeQuery,
  parseModelJson,
  prepareRecommendationContext,
  readBoundedBody,
  validatePicks,
} from "../../src/shared/recommendCore.js";

const headers = {
  "Content-Type": "application/json; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  "Cache-Control": "no-store",
};
const json = (status, body, extra = {}) => new Response(JSON.stringify(body), { status, headers: { ...headers, ...extra } });

const UNAVAILABLE = "The AI assistant is unavailable right now. Please use the search box instead.";
const FAILED = "The AI assistant couldn't answer just now. Please try again in a moment.";
const CATALOG_TTL_MS = 5 * 60 * 1000;
const STALE_MS = 5 * 60 * 1000;
const limiter = createRateLimiter({ limit: 6, windowMs: 60000 });

let cached = { at: 0, tools: null };
let inflight = null;

export function resetRecommendStateForTests() {
  cached = { at: 0, tools: null };
  inflight = null;
}

function logEvent(fields) {
  console.info(JSON.stringify({ event: "recommend", promptVersion: PROMPT_VERSION, ...fields }));
}

async function getTools(context, now) {
  if (Array.isArray(context?.tools)) return { tools: context.tools, cache: "injected" };
  if (cached.tools && now - cached.at < CATALOG_TTL_MS) return { tools: cached.tools, cache: "hit" };
  if (!inflight) {
    const loader = context?.loadCatalog || (() => loadCatalogFromSheet(sheetConfigFromEnv(process.env)));
    inflight = Promise.resolve()
      .then(() => loader())
      .finally(() => {
        inflight = null;
      });
  }
  let catalog = null;
  try {
    catalog = await inflight;
  } catch {
    catalog = null;
  }
  if (!catalog) {
    if (cached.tools && now - cached.at < CATALOG_TTL_MS + STALE_MS) return { tools: cached.tools, cache: "stale" };
    return { tools: null, cache: "miss" };
  }
  cached = { at: now, tools: flattenCatalog(catalog) };
  return { tools: cached.tools, cache: "refresh" };
}

function isJsonContentType(value) {
  return (value || "").split(";")[0].trim().toLowerCase() === "application/json";
}

function callerKey(context) {
  const ip = typeof context?.ip === "string" ? context.ip.trim() : "";
  return ip || "untrusted";
}

export default async (request, context = {}) => {
  if (request.method !== "POST") return json(405, { error: "Method not allowed" }, { Allow: "POST" });

  const apiKey = (process.env.NVIDIA_API_KEY || "").trim();
  if (!apiKey) return json(503, { error: UNAVAILABLE });

  const now = typeof context.now === "number" ? context.now : Date.now();
  const rl = limiter.check(callerKey(context), now);
  if (!rl.allowed) {
    logEvent({ status: 429, cache: "skipped", provider: "not-called" });
    return json(429, { error: "Too many requests. Please wait a minute and try again." }, { "Retry-After": String(rl.retryAfter) });
  }

  if (!isJsonContentType(request.headers.get("content-type"))) return json(415, { error: "Send JSON." });
  const bodyRead = await readBoundedBody(request);
  if (!bodyRead.ok) return json(413, { error: "Request too large." });
  let body;
  try {
    body = JSON.parse(bodyRead.text);
  } catch {
    return json(400, { error: "Invalid request." });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json(400, { error: "Invalid request." });
  const q = normalizeQuery(body.query);
  if (!q.ok) return json(400, { error: q.error });

  const loaded = await getTools(context, now);
  if (!loaded.tools?.length) return json(502, { error: FAILED, outcome: "provider-unavailable" });

  const model = (process.env.NIM_MODEL || "").trim() || DEFAULT_NIM_MODEL;

  // One broad-request path: prepareRecommendationContext asks one short
  // question, with the original mandatory conditions kept, instead of calling
  // the model or reporting a no-match.
  const requirements = analyzeRequirements(q.query);
  const prepared = prepareRecommendationContext(loaded.tools, q.query);
  if (prepared.outcome === "refine") {
    logEvent({
      status: 200,
      model,
      cache: loaded.cache,
      candidates: 0,
      eligible: loaded.tools.length,
      accepted: 0,
      provider: "not-called",
      outcome: "refine",
      required: requirements.required,
      preferred: requirements.preferred,
    });
    return json(200, { picks: [], outcome: "refine", refine: prepared.refine });
  }
  if (prepared.outcome === "unsupported-requirement") {
    logEvent({
      status: 200,
      model,
      cache: loaded.cache,
      candidates: 0,
      eligible: loaded.tools.length,
      accepted: 0,
      provider: "not-called",
      outcome: "unsupported-requirement",
      required: requirements.required,
      preferred: requirements.preferred,
      constraint: "abstain",
    });
    return json(200, { picks: [], outcome: "unsupported-requirement" });
  }
  const compactStarted = Date.now();
  const compact = prepared.catalog;
  const compactMs = Date.now() - compactStarted;
  const result = await callNim({
    apiKey,
    model,
    messages: buildMessages(q.query, compact.text, {
      ...requirements,
      ...(prepared.capability ? { task: prepared.capability } : {}),
    }),
    fetchImpl: context.fetchImpl,
  });

  const baseLog = {
    model,
    ms: result.ms,
    compactMs,
    cache: loaded.cache,
    candidates: compact.included,
    eligible: compact.total,
    contextChars: compact.text.length,
    strategy: compact.strategy,
    required: requirements.required,
    preferred: requirements.preferred,
    excluded: requirements.excluded,
  };

  if (!result.ok) {
    // Provider failure is reported separately from a validation failure. The
    // public body names the outcome and never includes the upstream body.
    const outcome = result.kind === "timeout" || result.kind === "network" || result.kind === "upstream" || result.kind === "auth" || result.kind === "rate-limited"
      ? "provider-unavailable"
      : "invalid-output";
    logEvent({ ...baseLog, status: 502, provider: "failed", outcome: result.kind || "upstream" });
    return json(502, { error: FAILED, outcome });
  }

  const parsed = parseModelJson(result.content);
  if (!parsed) {
    logEvent({ ...baseLog, status: 502, provider: "malformed", outcome: "invalid-json" });
    return json(502, { error: FAILED, outcome: "invalid-output" });
  }
  const verdict = validatePicks(parsed, compact.candidates);
  if (!verdict.ok) {
    logEvent({
      ...baseLog,
      status: 502,
      accepted: 0,
      rejected: verdict.rejected,
      provider: "ungrounded",
      outcome: "validation",
      promptTokens: result.usage?.promptTokens ?? null,
      completionTokens: result.usage?.completionTokens ?? null,
    });
    return json(502, { error: FAILED, outcome: "invalid-output" });
  }
  const constrained = applyRequestConstraints(q.query, verdict.picks, compact.candidates);
  const fitted = applyTaskFit(q.query, constrained.picks, compact.candidates);
  const outcome = fitted.picks.length ? "recommended" : parsed.length === 0 ? "no-match" : "rejected-selections";
  logEvent({
    ...baseLog,
    status: 200,
    accepted: fitted.picks.length,
    rejected: verdict.rejected + constrained.dropped + fitted.dropped,
    regrounded: verdict.regrounded || 0,
    provider: "ok",
    outcome,
    constraint: constrained.required.length ? "filtered" : "none",
    promptTokens: result.usage?.promptTokens ?? null,
    completionTokens: result.usage?.completionTokens ?? null,
  });
  return json(200, { picks: fitted.picks, outcome });
};

export const config = {
  path: "/api/recommend",
  method: "POST",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
