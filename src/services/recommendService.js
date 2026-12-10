import { normalizeQuery } from "../utils/recommendLimits.js";

const GENERIC_ERROR = "The AI assistant couldn't answer just now. Please try again in a moment.";

/**
 * Asks the same-origin /api/recommend function for tool picks.
 * Does not shorten an over-limit query and send a different request.
 * @param {string} query
 * @param {AbortSignal} [signal]
 * @returns {Promise<{ picks: { id: string, reason: string }[], outcome?: string, refine?: object }>}
 */
export async function fetchRecommendations(query, signal) {
  const prepared = normalizeQuery(query);
  if (!prepared.ok) throw new Error(prepared.error);
  let response;
  try {
    response = await fetch("/api/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query: prepared.query }),
      signal,
    });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new Error("Couldn't reach the AI assistant. Check your connection and try again.");
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok) {
    const message = typeof data?.error === "string" && data.error.length < 200 && !/nvapi|bearer|stack|at\s+\w+\s*\(/i.test(data.error) ? data.error : GENERIC_ERROR;
    const error = new Error(message);
    error.outcome = data?.outcome === "invalid-output" ? "invalid-output" : "provider-unavailable";
    throw error;
  }
  if (!data || typeof data !== "object" || !Array.isArray(data.picks)) {
    throw new Error(GENERIC_ERROR);
  }
  const picks = data.picks
    .filter((pick) => pick && typeof pick.id === "string" && pick.id.trim())
    .map((pick) => ({ id: pick.id, reason: typeof pick.reason === "string" ? pick.reason : "" }));
  const result = { picks };
  if (typeof data.outcome === "string" && data.outcome.length < 40) result.outcome = data.outcome;
  if (data.refine && typeof data.refine === "object" && typeof data.refine.question === "string" && Array.isArray(data.refine.options)) {
    result.refine = {
      question: data.refine.question,
      options: data.refine.options
        .filter((option) => option && typeof option.label === "string" && typeof option.query === "string")
        .slice(0, 6)
        .map((option) => ({ id: String(option.id || option.label), label: option.label, query: option.query })),
      ...(Array.isArray(data.refine.kept)
        ? { kept: data.refine.kept.filter((value) => typeof value === "string" && value.length < 40).slice(0, 4) }
        : {}),
    };
  }
  return result;
}
