import { createHash } from "node:crypto";
import { loadCatalogFromSheet, sheetConfigFromEnv } from "../../src/shared/catalogCore.js";

/** Matches the public browser freshness already advertised by Cache-Control. */
const FRESH_MS = 60 * 1000;
/** Matches Netlify-CDN-Cache-Control stale-while-revalidate on the success path. */
const STALE_MS = 600 * 1000;

const securityHeaders = {
  "Content-Type": "application/json; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
};

const successCache = {
  "Cache-Control": "public, max-age=60",
  "Netlify-CDN-Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
};

let cached = null;
let inflight = null;
let nowFn = () => Date.now();

export function resetCatalogStateForTests() {
  cached = null;
  inflight = null;
  nowFn = () => Date.now();
}

/** Test clock only. Production calls use Date.now. */
export function setCatalogNowForTests(fn) {
  nowFn = typeof fn === "function" ? fn : () => Date.now();
}

function etagFor(body) {
  return `W/"${createHash("sha256").update(body).digest("hex")}"`;
}

function jsonResponse(status, body, extra = {}) {
  return new Response(body, { status, headers: { ...securityHeaders, ...extra } });
}

function cachedResponse(request, entry, now, stale) {
  const headers = {
    ETag: entry.etag,
    "X-Catalog-Cache": stale ? "stale" : "hit",
    Age: String(Math.max(0, Math.floor((now - entry.at) / 1000))),
  };
  if (stale) {
    headers["Cache-Control"] = "no-store";
    headers["Netlify-CDN-Cache-Control"] = "no-store";
  } else {
    Object.assign(headers, successCache);
  }
  const matches = request.headers.get("if-none-match") === entry.etag;
  if (matches && !stale) return new Response(null, { status: 304, headers: { ...securityHeaders, ...headers } });
  return jsonResponse(200, entry.body, headers);
}

async function readCatalog() {
  const catalog = await loadCatalogFromSheet(sheetConfigFromEnv(process.env));
  const entries = catalog?.counts?.entries;
  if (!catalog || !Array.isArray(catalog.groups) || catalog.groups.length === 0 || !Number.isInteger(entries) || entries < 1) {
    return null;
  }
  const body = JSON.stringify(catalog);
  return { at: nowFn(), body, etag: etagFor(body) };
}

export default async (request) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return jsonResponse(405, JSON.stringify({ error: "Method not allowed" }), { Allow: "GET, HEAD", "Cache-Control": "no-store" });
  }

  const now = nowFn();
  if (cached && now - cached.at < FRESH_MS) return cachedResponse(request, cached, now, false);

  if (!inflight) {
    inflight = readCatalog().finally(() => {
      inflight = null;
    });
  }
  let entry = null;
  try {
    entry = await inflight;
  } catch {
    entry = null;
  }
  if (!entry) {
    if (cached && now - cached.at < FRESH_MS + STALE_MS) return cachedResponse(request, cached, now, true);
    return jsonResponse(502, JSON.stringify({ error: "Catalog unavailable" }), { "Cache-Control": "no-store" });
  }
  cached = entry;
  return cachedResponse(request, cached, now, false);
};

export const config = { path: "/api/catalog" };
