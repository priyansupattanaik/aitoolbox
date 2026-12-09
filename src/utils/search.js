/**
 * Deterministic directory search. It runs in the browser over the whole catalog:
 * no inference, no network, no extra dependency.
 *
 * Matching is token based (every query word must hit), with plural folding, a
 * small set of task synonyms and a bounded typo fallback. Hits are ranked so an
 * exact name beats a category hit and a category hit beats a description hit.
 * An exact task-shortcut query uses the documented task matcher instead.
 */
import { taskByQuery } from "./tasks.js";

/** Words that carry no retrieval signal on their own. "ai" is deliberately kept. */
const STOPWORDS = new Set([
  "the", "a", "an", "to", "for", "with", "of", "and", "or", "in", "on", "at", "by",
  "my", "me", "i", "we", "you", "it", "is", "are", "be", "do", "does", "that", "this",
  "want", "need", "find", "help", "something", "some", "any", "best", "good", "use",
  "using", "from", "like", "into", "make", "how", "what", "which", "can", "about",
  "tool", "tools", "app", "apps", "please", "show", "give", "get",
]);

/**
 * Task wording a beginner uses, mapped to words the catalog actually stores.
 * Deliberately narrow: broad words ("agent", "search", "design") would pull in
 * most of the catalog and make a task shortcut meaningless.
 */
const TASK_SYNONYMS = {
  edit: ["editor", "editing"],
  editor: ["edit", "editing"],
  video: ["movie", "clip"],
  movie: ["video"],
  image: ["picture", "photo"],
  picture: ["image", "photo"],
  photo: ["image", "picture"],
  draw: ["image", "art"],
  art: ["image", "creative"],
  song: ["music", "audio"],
  music: ["audio", "song"],
  speak: ["speech", "voice", "tts"],
  speech: ["voice", "audio", "tts"],
  talk: ["voice", "speech"],
  write: ["writing"],
  writing: ["write"],
  blog: ["writing"],
  code: ["coding", "programming"],
  coding: ["code", "programming"],
  program: ["code", "coding"],
  website: ["web", "site", "frontend"],
  app: ["application", "software"],
  study: ["learning", "education"],
  learn: ["learning"],
  research: ["papers"],
  pdf: ["document"],
  document: ["pdf", "docs"],
  summarize: ["summary", "summarise"],
  translate: ["translation", "language"],
  transcribe: ["transcription", "subtitle"],
  subtitle: ["subtitles", "transcription"],
  automate: ["automation", "workflow"],
  automation: ["automate", "workflow"],
  agent: ["agents", "assistant"],
  chat: ["chatbot", "assistant", "llm"],
  local: ["locally", "offline", "self-hosted"],
  offline: ["local", "on-device"],
};

const normalizeWord = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Splits on anything that is not a letter, number or combining mark. */
export function normalizeQueryText(query) {
  return normalizeWord(query).replace(/[^\p{L}\p{N}\p{M}]+/gu, " ").trim();
}

export function queryTokens(query) {
  const words = normalizeQueryText(query).split(" ").filter(Boolean);
  const tokens = [];
  for (const word of words) {
    if (word.length < 2 || STOPWORDS.has(word)) continue;
    tokens.push(word);
    const stem = singular(word);
    if (stem !== word) tokens.push(stem);
  }
  return [...new Set(tokens)].slice(0, 12);
}

/** Bounded plural folding. Does not touch -ss, -us, -is words. */
export function singular(word) {
  if (word.length >= 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length >= 5 && word.endsWith("es") && /(?:ch|sh|x|z|ss)es$/.test(word)) return word.slice(0, -2);
  if (word.length >= 4 && word.endsWith("s") && !/(?:ss|us|is)$/.test(word)) return word.slice(0, -1);
  return word;
}

/** Cached per-tool haystack. Entries are built once per catalog load. */
export function searchIndexOf(tool) {
  if (tool && tool.__search) return tool.__search;
  const name = normalizeQueryText(tool?.name);
  const category = normalizeQueryText(tool?.categoryName || tool?.category);
  const description = normalizeQueryText(`${tool?.shortDescription || ""} ${tool?.description || ""}`);
  const host = normalizeQueryText(tool?.host);
  const source = normalizeQueryText(tool?.source);
  const index = {
    name,
    category,
    description,
    host,
    source,
    words: `${name} ${category} ${description} ${host} ${source}`.split(" ").filter(Boolean),
  };
  if (tool && typeof tool === "object") {
    Object.defineProperty(tool, "__search", { value: index, enumerable: false, configurable: true });
  }
  return index;
}

function editDistanceAtMostOne(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
      continue;
    }
    edits += 1;
    if (edits > 1) return false;
    if (a.length > b.length) i += 1;
    else if (b.length > a.length) j += 1;
    else {
      i += 1;
      j += 1;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

/** Bounded typo fallback for long words only. */
function fuzzyHit(words, token) {
  if (token.length < 5) return false;
  for (const word of words) {
    if (word.length < 4 || Math.abs(word.length - token.length) > 1) continue;
    if (editDistanceAtMostOne(word, token)) return true;
  }
  return false;
}

function tokenHit(index, token) {
  if (index.name.includes(token)) return true;
  if (index.category.includes(token)) return true;
  if (index.description.includes(token)) return true;
  if (index.host.includes(token)) return true;
  if (index.source.includes(token)) return true;
  const synonyms = TASK_SYNONYMS[token];
  if (synonyms && synonyms.some((word) => index.description.includes(word) || index.name.includes(word) || index.category.includes(word))) {
    return true;
  }
  return fuzzyHit(index.words, token);
}

function tokenScore(index, token) {
  if (index.name === token) return 120;
  if (index.name.startsWith(`${token} `) || index.name.startsWith(token)) return 70;
  if (index.name.includes(` ${token}`)) return 45;
  if (index.name.includes(token)) return 30;
  if (index.category.includes(token)) return 14;
  if (index.host.includes(token)) return 10;
  if (index.description.includes(token)) return 6;
  const synonyms = TASK_SYNONYMS[token];
  if (synonyms) {
    if (synonyms.some((word) => index.name.includes(word))) return 12;
    if (synonyms.some((word) => index.description.includes(word) || index.category.includes(word))) return 4;
  }
  if (fuzzyHit(index.words, token)) return 2;
  return 0;
}

/**
 * Tests one tool against a prepared query.
 * @returns {{ match: boolean, score: number }}
 */
export function matchTool(tool, prepared) {
  if (prepared?.task) return prepared.task.match(tool);
  if (!prepared || !prepared.tokens.length) return { match: true, score: 0 };
  const index = searchIndexOf(tool);
  let score = 0;
  for (const token of prepared.tokens) {
    if (!tokenHit(index, token)) return { match: false, score: 0 };
    score += tokenScore(index, token);
  }
  if (prepared.phrase && index.name.includes(prepared.phrase)) score += 60;
  if (prepared.phrase && index.category.includes(prepared.phrase)) score += 10;
  return { match: true, score };
}

/** Prepared query object reused for every tool on every keystroke. */
export function prepareSearch(query) {
  const text = normalizeQueryText(query);
  if (!text) return { query: "", phrase: "", tokens: [], task: null };
  const task = taskByQuery(text);
  if (task) return { query: text, phrase: text, tokens: [], task };
  return { query: text, phrase: text, tokens: queryTokens(query), task: null };
}
