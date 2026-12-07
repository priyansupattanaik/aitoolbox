const NAME_SORT_OPTIONS = { sensitivity: "base", numeric: true };

/**
 * Validates whether a string is a valid YYYY-MM-DD date.
 *
 * @param {string} value
 * @returns {string} The valid ISO date or empty string
 */
export function validateIsoDate(value) {
  if (!value || typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return "";
  }
  const [year, month, day] = value.trim().split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return "";
  }
  return value.trim();
}

/**
 * Formats an ISO YYYY-MM-DD date string into a localized human-readable string.
 *
 * @param {string} iso
 * @returns {string}
 */
export function formatSheetDate(iso) {
  if (!iso || typeof iso !== "string") return "";
  try {
    const valid = validateIsoDate(iso);
    if (!valid) return "";
    const [year, month, day] = valid.split("-").map(Number);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${day} ${months[month - 1]} ${year}`;
  } catch {
    return "";
  }
}

/** Monospace metadata date: "03 Dec 2026". Built from parts so the day never shifts by timezone. */
export function formatMetaDate(iso) {
  const valid = validateIsoDate(iso);
  if (!valid) return "";
  const [year, month, day] = valid.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${String(day).padStart(2, "0")} ${months[month - 1]} ${year}`;
}

/** Lowercase day and month for the recently-added strip: "6 dec". */
export function formatDayMonth(iso) {
  const valid = validateIsoDate(iso);
  if (!valid) return "";
  const [, month, day] = valid.split("-").map(Number);
  const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  return `${day} ${months[month - 1]}`;
}

/**
 * Natural language comparison for tool names.
 *
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function compareNames(a = "", b = "") {
  return nameSortKey(a).localeCompare(nameSortKey(b), "en", NAME_SORT_OPTIONS);
}

/** Ignores leading punctuation such as "/" or "@" so "/awwwards" sorts under A. */
function nameSortKey(value) {
  const text = String(value ?? "").trim();
  return text.replace(/^[^\p{L}\p{N}]+/u, "") || text;
}

/**
 * Extracts the single uppercase initial key for grouping (A-Z, or # for numbers/symbols).
 *
 * @param {string} name
 * @returns {string}
 */
export function sectionKey(name = "") {
  const char = String(name).trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(char) ? char : "#";
}

/**
 * Formats count with singular or plural noun.
 *
 * @param {number} count
 * @param {string} singular
 * @param {string} pluralForm
 * @returns {string}
 */
export function plural(count, singular, pluralForm) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

/** Header count line. Uses singular nouns when the live count is one. */
export function headerCountLabel(totalTools, totalCategories) {
  return `${plural(totalTools, "tool", "tools")} · ${plural(totalCategories, "category", "categories")}`;
}

/** Footer count sentence. */
export function footerCountLabel(totalTools, totalCategories) {
  return `${plural(totalTools, "tool", "tools")} across ${plural(totalCategories, "category", "categories")}.`;
}
