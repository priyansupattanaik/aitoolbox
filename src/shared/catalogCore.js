/**
 * Shared catalog logic. Used by the Netlify Function (server) and by tests.
 * The browser never imports this file, so the spreadsheet id stays server-side.
 */
import { parseCsv, rowsToObjects } from "../utils/csvParser.js";
import { validateIsoDate } from "../utils/formatters.js";
import { hostFromUrl, safeHttpUrl } from "../utils/url.js";

export const DEFAULT_SHEET = {
  sheetId: "1-IwOX6VT-09OXTnzturlks0VtvcRHtPrIIx58jCMfrM",
  toolsGid: "1104429197",
  categoriesGid: "119010883",
};

export function sheetConfigFromEnv(env = {}) {
  return {
    sheetId: (env.SHEET_ID || DEFAULT_SHEET.sheetId).trim(),
    toolsGid: (env.TOOLS_GID || DEFAULT_SHEET.toolsGid).trim(),
    categoriesGid: (env.CATEGORIES_GID || DEFAULT_SHEET.categoriesGid).trim(),
  };
}

export function buildSheetCsvUrl(sheetId, gid) {
  const params = new URLSearchParams({ format: "csv", gid });
  return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId)}/export?${params}`;
}

/** Parses CSV text from Google into row objects, or null if it is not CSV. */
export function csvTextToRows(text) {
  if (!text || text.trimStart().startsWith("<")) return null;
  const rows = parseCsv(text);
  if (rows.length < 2) return null;
  return rowsToObjects(rows);
}

const RETRYABLE_STATUS = new Set([429, 500, 502, 503]);
const MAX_RETRY_WAIT_MS = 1000;

function retryDelayMs(response, elapsed) {
  const header = Number(response?.headers?.get?.("retry-after"));
  if (Number.isFinite(header) && header >= 0) return header * 1000;
  return Math.min(250, Math.max(0, elapsed));
}

async function fetchSheetOnce(url, fetchImpl, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = Date.now();
  try {
    const response = await fetchImpl(url, { signal: controller.signal, redirect: "follow" });
    const elapsed = Date.now() - started;
    if (!response.ok) {
      return {
        rows: null,
        elapsed,
        retryable: RETRYABLE_STATUS.has(response.status),
        retryAfterMs: retryDelayMs(response, elapsed),
      };
    }
    const rows = csvTextToRows(await response.text());
    return { rows, elapsed, retryable: rows == null, retryAfterMs: 250 };
  } catch (error) {
    const elapsed = Date.now() - started;
    const aborted = error?.name === "AbortError";
    return { rows: null, elapsed, retryable: !aborted, retryAfterMs: 250 };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * One sheet CSV download. A single extra attempt is allowed only for a fast,
 * idempotent, transient failure that still fits inside timeoutMs.
 * Timeouts are not retried. A Retry-After above one second is respected by
 * skipping the extra attempt.
 */
export async function fetchSheetRows(sheetId, gid, { fetchImpl = fetch, timeoutMs = 10000, sleepImpl = (ms) => new Promise((resolve) => setTimeout(resolve, ms)) } = {}) {
  const url = buildSheetCsvUrl(sheetId, gid);
  const first = await fetchSheetOnce(url, fetchImpl, timeoutMs);
  if (first.rows || !first.retryable) return first.rows;
  if (first.retryAfterMs > MAX_RETRY_WAIT_MS) return null;
  const remaining = timeoutMs - first.elapsed - first.retryAfterMs;
  if (remaining < 500) return null;
  await sleepImpl(first.retryAfterMs);
  const second = await fetchSheetOnce(url, fetchImpl, remaining);
  return second.rows;
}

const clean = (value) => String(value || "").trim();

/**
 * Dates the sheet uses as a stand-in when the real date a tool was added is unknown.
 * They are treated as "no date" so they are not shown or sorted as real dates.
 */
export const PLACEHOLDER_DATES = new Set(["2025-01-01"]);

function addedDate(value) {
  const iso = validateIsoDate(clean(value));
  return PLACEHOLDER_DATES.has(iso) ? "" : iso;
}

/** Readable name for a category id that has no row in the Categories tab, e.g. "agent-tools" -> "Agent Tools". */
export function humanizeCategoryId(id) {
  const words = clean(id).split(/[-_\s]+/).filter(Boolean);
  if (!words.length) return "Uncategorized";
  return words
    .map((w) => (w.length <= 2 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

/**
 * Turns sheet rows into the public catalog. Only fields the UI renders are kept;
 * every URL is restricted to http/https.
 */
export function buildCatalog(toolRows, catRows) {
  if (!Array.isArray(toolRows) || !toolRows.length) return null;

  const categories = (catRows || [])
    .filter((row) => clean(row.id) && clean(row.name))
    .map((row) => ({ id: clean(row.id), name: clean(row.name), description: clean(row.description) }));
  const categoryById = new Map(categories.map((c) => [c.id, c]));

  const groups = [];
  const groupById = new Map();
  let index = 0;

  for (const row of toolRows) {
    const name = clean(row.name);
    if (!name) continue;

    const categoryId = clean(row.category);
    const groupKey = categoryId || "(none)";
    if (!groupById.has(groupKey)) {
      const known = categoryById.get(categoryId);
      const group = {
        category: known
          ? { ...known }
          : { id: groupKey, name: humanizeCategoryId(categoryId), description: "" },
        tools: [],
      };
      groupById.set(groupKey, group);
      groups.push(group);
    }

    index += 1;
    const url = safeHttpUrl(row.url) || "";
    groupById.get(groupKey).tools.push({
      id: clean(row.id) || name,
      name,
      description: clean(row.description),
      shortDescription: clean(row.short_description),
      url,
      host: hostFromUrl(url),
      category: groupKey,
      icon: clean(row.icon),
      github: safeHttpUrl(row.github) || "",
      added: addedDate(row.date_added),
      source: clean(row.source),
      editorsPick: clean(row.editors_pick),
      index,
    });
  }

  if (!groups.length) return null;
  const entries = groups.reduce((n, g) => n + g.tools.length, 0);
  return {
    source: "spreadsheet",
    counts: { entries, categories: groups.length },
    groups,
  };
}

export async function loadCatalogFromSheet(config = DEFAULT_SHEET, options = {}) {
  const [toolRows, catRows] = await Promise.all([
    fetchSheetRows(config.sheetId, config.toolsGid, options),
    fetchSheetRows(config.sheetId, config.categoriesGid, options),
  ]);
  return buildCatalog(toolRows, catRows);
}
