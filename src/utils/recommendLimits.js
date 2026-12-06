/** Limits shared by the "Ask AI" box and the /api/recommend function. Safe to ship to the browser. */
export const MAX_QUERY_CHARS = 500;
export const MIN_QUERY_CHARS = 3;
export const MAX_PICKS = 5;
export const MAX_BODY_BYTES = 8192;

/**
 * Trims, collapses whitespace, strips control characters and counts Unicode code points.
 * The same result is used by the textarea counter and the recommendation endpoint.
 * @param {unknown} raw
 */
export function normalizeQuery(raw) {
  if (typeof raw !== "string") {
    return { ok: false, error: "Please describe what you need.", query: "", length: 0 };
  }
  const text = raw
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const length = [...text].length;
  if (length < MIN_QUERY_CHARS) {
    return { ok: false, error: "Please describe what you need in a few more words.", query: text, length };
  }
  if (length > MAX_QUERY_CHARS) {
    return { ok: false, error: `Please keep your request under ${MAX_QUERY_CHARS} characters.`, query: text, length };
  }
  return { ok: true, query: text, length };
}
