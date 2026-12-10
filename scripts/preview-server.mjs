/**
 * Local preview server for browser tests. Serves dist/ and mounts the real
 * Netlify functions under /api/. With ASK_MOCK=1 the NVIDIA call is replaced by
 * a deterministic mock, so UI states cost no live quota.
 *
 * Run: ASK_MOCK=1 node scripts/preview-server.mjs 4173
 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

try {
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
} catch {
  // No .env: the mock still works, the live path reports itself as unavailable.
}

const root = resolve("dist");
const port = Number(process.argv[2] || 4173);
const useMock = process.env.ASK_MOCK === "1";
const load = (path) => import(pathToFileURL(resolve(path)).href);

const catalog = (await load("netlify/functions/catalog.mjs")).default;
const recommend = (await load("netlify/functions/recommend.mjs")).default;

const MOCK_CALLS = { count: 0 };
const CALLER_SEQ = { count: 0 };
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

function providerMockFor(query) {
  const body = (content) => ({ choices: [{ message: { content } }], usage: { prompt_tokens: 8800, completion_tokens: 36, total_tokens: 8836 } });
  MOCK_CALLS.count += 1;
  if (/slow request/i.test(query)) {
    return new Promise((_resolve, reject) => {
      setTimeout(() => reject(Object.assign(new Error("aborted"), { name: "AbortError" })), 3000);
    });
  }
  if (/^video editor$/i.test(query.trim()) || /fails? now|timeout/i.test(query)) {
    return Promise.reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
  }
  if (/nothing matches/i.test(query)) return Promise.resolve(Response.json(body('{"picks":[]}')));
  if (/bad output/i.test(query)) return Promise.resolve(Response.json(body("Sorry, I cannot answer that.")));
  return Promise.resolve(
    Response.json(
      body('{"picks":[{"ref":1,"reason":"Edits video and audio in the browser."},{"ref":2,"reason":"Creates images from a short text prompt."}]}')
    )
  );
}

const mockFetch = async (_url, init) => {
  const payload = JSON.parse(init.body);
  const userText = payload.messages[1].content;
  let query = "";
  try {
    query = JSON.parse(userText.slice(userText.indexOf("{"))).request || "";
  } catch {
    query = "";
  }
  return providerMockFor(query);
};

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${port}`);
  if (url.pathname === "/__mock-calls") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ calls: MOCK_CALLS.count }));
    return;
  }
  if (url.pathname === "/__reset-mock") {
    MOCK_CALLS.count = 0;
    res.writeHead(200, { "content-type": "application/json" });
    res.end("{}");
    return;
  }
  try {
    if (url.pathname === "/api/catalog") {
      const response = await catalog(reqToRequest(req, url));
      return sendResponse(res, response);
    }
    if (url.pathname === "/api/recommend") {
      // A distinct caller key per request keeps the browser suite independent of
      // the per-IP limiter, which the unit tests cover directly.
      CALLER_SEQ.count += 1;
      const response = await recommend(reqToRequest(req, url), {
        ip: `local-${CALLER_SEQ.count}`,
        now: Date.now(),
        ...(useMock ? { fetchImpl: mockFetch } : {}),
      });
      return sendResponse(res, response);
    }
    if (url.pathname.startsWith("/api/")) {
      res.writeHead(404, { "content-type": "application/json" });
      res.end('{"error":"not found"}');
      return;
    }
    const file = join(root, url.pathname === "/" ? "index.html" : url.pathname);
    if (!file.startsWith(root)) {
      res.writeHead(403);
      res.end();
      return;
    }
    let target = file;
    try {
      const info = await stat(target);
      if (info.isDirectory()) target = join(target, "index.html");
    } catch {
      target = join(root, "index.html");
    }
    const data = await readFile(target);
    res.writeHead(200, { "content-type": TYPES[extname(target)] || "application/octet-stream" });
    res.end(data);
  } catch (err) {
    res.writeHead(500, { "content-type": "text/plain" });
    res.end(`server error: ${err?.message || "unknown"}`);
  }
});

function reqToRequest(req, url) {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === "string") headers.set(key, value);
  }
  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  return new Request(url.href, {
    method: req.method,
    headers,
    body: hasBody ? req : undefined,
    duplex: hasBody ? "half" : undefined,
  });
}

async function sendResponse(res, response) {
  const text = await response.text();
  const headers = {};
  response.headers.forEach((value, key) => {
    if (key !== "content-encoding" && key !== "content-length") headers[key] = value;
  });
  res.writeHead(response.status, headers);
  res.end(text);
}

server.listen(port, "127.0.0.1", () => {
  console.log(`preview on http://127.0.0.1:${port} (mock=${useMock})`);
});
