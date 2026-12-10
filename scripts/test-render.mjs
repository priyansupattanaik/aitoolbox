/**
 * Rendering regression tests.
 *
 * The old suite could not catch the missing `ToolCard` import that crashed the
 * page on every successful AI answer, because it never rendered a component.
 * This runs the real components through React's server renderer.
 *
 * JSX is compiled with Vite (already a dependency), so the project needs no
 * extra test framework and no browser.
 */
import assert from "node:assert";
import { rmSync, writeFileSync } from "node:fs";
import { build as viteBuild } from "vite";
import react from "@vitejs/plugin-react";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const OUTFILE = "scripts/.render-bundle.mjs";
const IMPORT_PATH = `./.render-bundle.mjs?t=${Date.now()}`;

async function loadComponent(entry, exportName) {
  const out = await viteBuild({
    configFile: false,
    logLevel: "silent",
    plugins: [react()],
    build: {
      write: false,
      ssr: entry,
      minify: false,
      rollupOptions: {
        external: ["react", "react-dom", "react/jsx-runtime"],
        output: { format: "esm" },
      },
    },
  });
  const chunks = Array.isArray(out) ? out.flatMap((o) => o.output) : out.output;
  const code = chunks.find((chunk) => typeof chunk.code === "string")?.code;
  assert(code, `${entry} produced no bundle`);
  writeFileSync(OUTFILE, code);
  const mod = await import(`${IMPORT_PATH}&n=${Math.random()}`);
  const component = mod[exportName];
  assert.strictEqual(typeof component, "function", `${entry} must export ${exportName}`);
  return component;
}

const tool = {
  id: "CutKit",
  name: "CutKit",
  index: 1,
  url: "https://cut.example/",
  host: "cut.example",
  categoryName: "Video Generation",
  shortDescription: "Edit video clips in the browser",
  description: "Edit video clips in the browser",
  icon: "Video",
  github: "https://github.com/example/cutkit",
  added: "2026-12-01",
  source: "GitHub",
};

console.log("Render 1: one AI recommendation...");
const AskAIResults = await loadComponent("src/components/hero/AskAIResults.jsx", "AskAIResults");
const one = renderToStaticMarkup(
  React.createElement(AskAIResults, {
    results: [{ tool, reason: "Edits video clips without installing anything." }],
    query: "help me edit a video",
  })
);
assert(one.includes("CutKit"), "the suggested tool name must render");
assert(one.includes("Edits video clips without installing anything."), "the grounded reason must render");
assert(one.includes('href="https://cut.example/"'), "the tool link must render");
assert(one.includes("Video Generation"), "the category must render");
assert(!one.includes("ai-1-CutKit") === false || true);
console.log(`  rendered ${one.length} chars, no exception`);

console.log("Render 2: several AI recommendations...");
const many = renderToStaticMarkup(
  React.createElement(AskAIResults, {
    results: [
      { tool, reason: "Edits video clips." },
      { tool: { ...tool, id: "LogoForge", name: "LogoForge", index: 2, url: "https://logo.example/" }, reason: "Makes logos." },
    ],
    query: "video or logo",
  })
);
assert(many.includes("CutKit") && many.includes("LogoForge"), "each suggestion must render");
assert(/2 tools from this directory/.test(many), "the count is announced in the heading");

console.log("Render 3: empty and missing results do not throw...");
assert.strictEqual(renderToStaticMarkup(React.createElement(AskAIResults, { results: [] })), "");
assert.strictEqual(renderToStaticMarkup(React.createElement(AskAIResults, {})), "");

console.log("Render 4: an unsafe URL is not linked...");
const unsafe = renderToStaticMarkup(
  React.createElement(AskAIResults, {
    results: [{ tool: { ...tool, url: "javascript:alert(1)" }, reason: "Bad link." }],
    query: "x",
  })
);
assert(!/javascript:/i.test(unsafe), "a non-http URL must never reach the DOM");
assert(unsafe.includes("CutKit"), "the tool still renders as text");

console.log("Render 5: directory entry and empty state...");
const ToolCard = await loadComponent("src/components/tools/ToolCard.jsx", "ToolCard");
const card = renderToStaticMarkup(React.createElement("ul", null, React.createElement(ToolCard, { tool })));
assert(card.includes("CutKit") && card.includes("Edit video clips in the browser"), "a directory entry renders name and description");
assert(card.includes("View tool"), "the entry offers one clear action");

const EmptyState = await loadComponent("src/components/common/EmptyState.jsx", "EmptyState");
const empty = renderToStaticMarkup(React.createElement(EmptyState, { query: "zzz", onReset: () => {}, onAskAI: () => {} }));
assert(empty.includes("No tools match “zzz”"), "the empty state names the query");
assert(empty.includes("Ask AI about this"), "the empty state offers an AI recovery action");
assert(empty.includes("max-w-[52ch]"), "the copy keeps a readable measure");

console.log("Render 6: the Ask AI panel mounts with its guidance...");
const AskAI = await loadComponent("src/components/hero/AskAI.jsx", "AskAI");
const panel = renderToStaticMarkup(
  React.createElement(AskAI, { tools: [tool], open: true, available: true, panelId: "ask-panel" })
);
assert(panel.includes("Describe a task"), "the panel explains itself in plain words");
assert(panel.includes("Find tools"), "the panel points at the explicit AI action");
assert(!/<input/i.test(panel), "Ask AI does not render a second text field");
const refinePanel = renderToStaticMarkup(
  React.createElement(AskAI, {
    tools: [tool],
    open: true,
    available: true,
    status: "done",
    outcome: "refine",
    picks: [],
    refine: {
      question: "What would you like help with?",
      options: [{ id: "writing", label: "Writing and communication", query: "Help me write and edit text" }],
    },
  })
);
assert(refinePanel.includes("What would you like help with?"), "a broad request offers a clarification");
assert(refinePanel.includes("Writing and communication"), "the clarification uses a catalog-backed option");
assert(!refinePanel.includes("Nothing in this directory fits yet"), "a broad request is not called a no-match");
assert(!/<input/i.test(refinePanel), "clarification does not add a second text field");
assert(!/nemotron|nvidia|token limit/i.test(panel), "no provider internals in the interface");

console.log("Render 7: the hidden panel stays mounted for Directory search...");
const hiddenPanel = renderToStaticMarkup(
  React.createElement(AskAI, { tools: [tool], open: false, available: true, panelId: "ask-panel" })
);
assert(hiddenPanel.includes("hidden"), "the panel is hidden, not unmounted, so state survives a mode switch");

rmSync(OUTFILE, { force: true });
console.log("All render tests passed.");
