import { SITE_CONFIG } from "../config/site.js";

const CATALOG_ENDPOINT = "/api/catalog";

/**
 * Loads the catalog from the site's own API. The API reads the Google Sheet
 * server-side, so no spreadsheet address ships in the browser bundle.
 *
 * `cache: "no-cache"` makes the browser revalidate with the server every time
 * (a cheap 304 when nothing changed), so a sheet edit is never hidden by the
 * browser's HTTP cache.
 *
 * @returns {Promise<object|null>} the catalog, with `version` set to the response ETag
 */
export async function loadCatalogFromSpreadsheet({ timeoutMs = 15000, fetchImpl = fetch } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(CATALOG_ENDPOINT, {
      headers: { Accept: "application/json" },
      cache: "no-cache",
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (!data || !Array.isArray(data.groups) || !data.groups.length) return null;
    const entries = data.counts?.entries ?? 0;
    return {
      ...data,
      version: response.headers?.get?.("etag") || `${entries}:${JSON.stringify(data.counts || {})}`,
      site: { title: SITE_CONFIG.title, author: SITE_CONFIG.author, language: SITE_CONFIG.language },
      description: `AI ToolBox lists ${entries} entries from the spreadsheet.`,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
