/** The one-line text shown on a tool card: short_description, else the full description. */
export function cardSummary(tool) {
  const short = String(tool?.shortDescription || "").replace(/\s+/g, " ").trim();
  if (short) return short;
  return String(tool?.description || "").replace(/\s+/g, " ").trim();
}

/**
 * The newest tools by date added (YYYY-MM-DD). Tools without a real date are ignored.
 * Ties on the same date go to the tool lower in the sheet (higher index) first.
 */
export function recentlyAdded(tools, limit = 5) {
  return (Array.isArray(tools) ? tools : [])
    .filter((t) => /^\d{4}-\d{2}-\d{2}$/.test(t?.added || ""))
    .slice()
    .sort((a, b) => (a.added < b.added ? 1 : a.added > b.added ? -1 : (b.index || 0) - (a.index || 0)))
    .slice(0, limit);
}

export const EDITORS_PICK_ID = "editors-pick";

/** localStorage key for whether the Editor's Pick section is expanded. */
export const EDITORS_PICK_OPEN_KEY = "aitoolbox:editors-pick-open";

/** First visit: Editor's Pick starts collapsed (a visitor's own choice is remembered). */
export const EDITORS_PICK_DEFAULT_OPEN = false;

/** Newest real date_added (YYYY-MM-DD) in the catalog, or "" when none is set. */
export function latestAddedDate(tools) {
  let latest = "";
  for (const t of Array.isArray(tools) ? tools : []) {
    const added = t?.added || "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(added) && added > latest) latest = added;
  }
  return latest;
}

/**
 * Tools tagged for Editor's Pick, grouped by their subgroup label.
 * Groups keep the order they first appear in the sheet; tools keep sheet order.
 */
export function groupEditorsPick(tools) {
  const groups = [];
  const byLabel = new Map();
  for (const t of (Array.isArray(tools) ? tools : []).slice().sort((a, b) => (a.index || 0) - (b.index || 0))) {
    const label = String(t?.editorsPick || "").trim();
    if (!label) continue;
    if (!byLabel.has(label)) {
      const g = { label, tools: [] };
      byLabel.set(label, g);
      groups.push(g);
    }
    byLabel.get(label).tools.push(t);
  }
  return groups;
}

/**
 * Read whether Editor's Pick should start expanded.
 * Missing or unreadable storage falls back to `fallback` (collapsed by default).
 */
export function readEditorsPickOpen(storage, fallback = EDITORS_PICK_DEFAULT_OPEN) {
  try {
    const value = storage?.getItem?.(EDITORS_PICK_OPEN_KEY);
    if (value == null) return fallback;
    return value === "1" || value === "true";
  } catch {
    return fallback;
  }
}

/** Persist whether Editor's Pick is expanded. Failures (private mode) are ignored. */
export function writeEditorsPickOpen(storage, open) {
  try {
    storage?.setItem?.(EDITORS_PICK_OPEN_KEY, open ? "1" : "0");
  } catch {
    /* ignore quota / access errors */
  }
}
