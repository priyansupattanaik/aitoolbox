/**
 * Beginner-facing task shortcuts.
 *
 * These are presentation labels, not catalog categories. Each shortcut is a
 * documented rule over the real catalog: an allow-list of real category ids, a
 * positive description test, an optional exclusion, and an ordering hint. No
 * product name is hardcoded and no popularity claim is made.
 *
 * The rule is resolved inside the ordinary search path, so the result count is
 * always explainable and every matching resource stays browsable.
 * Measured counts and the relevance review live in
 * artifacts/final-ux-ai-closure/AI_EVALUATION.md.
 */
export const TASK_SHORTCUTS = [
  {
    id: "images",
    label: "Create images",
    query: "create images",
    note: "Image and design categories; video generators are excluded because they do not create still images.",
    categories: ["image-generation", "creative"],
    match: /\b(?:image|photo|logo|illustration|graphic|design|artwork|art|avatar|thumbnail|upscal|picture)/i,
    boost: /\b(?:generat|edit|upscal|background|logo|photo|design)/i,
    exclude: /\b(?:image[- ]to[- ]video|text[- ]to[- ]video|video generation|video model|image search|3d reconstruction|splat)\b/i,
  },
  {
    id: "video",
    label: "Make videos",
    query: "make videos",
    note: "Video categories only. Video editors rank before generators because editing is the more common beginner task.",
    categories: ["video-generation", "ai-video", "launch-video-skills"],
    match: /\b(?:video|movie|clip)\b/i,
    boost: /\b(?:edit|editor|cut|trim|subtitle|caption|short)\b/i,
    exclude: null,
  },
  {
    id: "writing",
    label: "Write and edit",
    query: "write and edit",
    note: "Writing, document and speech categories. Code and pull-request tools are excluded.",
    categories: ["text-generation", "productivity", "audio", "text-to-speech"],
    match: /\b(?:writ|text|document|summar|rewrit|grammar|transcri|caption|essay|blog|email|note)/i,
    boost: /\b(?:writ|document|summar|rewrit|grammar|transcri)/i,
    exclude: /\b(?:code|coding|terminal|pull request)\b/i,
  },
  {
    id: "software",
    label: "Build software",
    query: "build software",
    note: "Software categories only. General references to code in other categories are not included.",
    categories: ["coding", "coding-agents"],
    match: /\b(?:code|coding|develop|program|software|api|ide|github|pull request|test)/i,
    boost: /\b(?:code|agent|ide|review|test|debug)/i,
    exclude: null,
  },
  {
    id: "learning",
    label: "Learn and research",
    query: "learn and research",
    note: "The Research & Learning category, so academic infrastructure in other categories stays out.",
    categories: ["research"],
    match: /./,
    boost: /\b(?:learn|research|paper|study|course|tutor|explain)/i,
    exclude: null,
  },
  {
    id: "automation",
    label: "Automate tasks",
    query: "automate tasks",
    note: "Everyday automation. Developer-only coding-agent glue, SDKs and benchmarks are excluded.",
    categories: ["productivity", "agent-tools", "agent-harnesses"],
    match: /\b(?:automat|workflow|browser|schedul|no-code|integrat)/i,
    boost: /\b(?:automat|workflow|personal|browser)/i,
    exclude: /\b(?:coding agent|coding agents|claude code|codex|cursor|sdk|framework|benchmark|kubernetes|pull request|gpu cluster)\b/i,
  },
];

const taskText = (tool) =>
  `${tool?.name || ""} ${tool?.shortDescription || ""} ${tool?.description || ""} ${tool?.categoryName || ""}`.toLowerCase();

/** The shortcut that matches the current query exactly, if any. */
export function activeTaskId(query) {
  const text = String(query || "").trim().toLowerCase();
  if (!text) return "";
  return TASK_SHORTCUTS.find((task) => task.query === text)?.id || "";
}

/**
 * Resolves an exact task phrase to a prepared matcher. search.js calls this on
 * every keystroke, so the rule runs in the same deterministic path as a normal
 * query and both produce a comparable score.
 *
 * @returns {null | { id: string, label: string, query: string, match: (tool: object) => { match: boolean, score: number } }}
 */
export function taskByQuery(query) {
  const text = String(query || "").trim().toLowerCase();
  const task = TASK_SHORTCUTS.find((item) => item.query === text);
  if (!task) return null;
  return {
    id: task.id,
    label: task.label,
    query: task.query,
    match(tool) {
      if (!tool) return { match: false, score: 0 };
      if (!task.categories.includes(tool.category)) return { match: false, score: 0 };
      const haystack = taskText(tool);
      if (!task.match.test(haystack)) return { match: false, score: 0 };
      if (task.exclude && task.exclude.test(haystack)) return { match: false, score: 0 };
      let score = 10;
      if (task.boost && task.boost.test(haystack)) score += 10;
      if (String(tool.name || "").toLowerCase().includes(task.id)) score += 5;
      return { match: true, score };
    },
  };
}
