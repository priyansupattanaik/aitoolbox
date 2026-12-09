/**
 * Beginner task shortcuts.
 *
 * These are presentation labels, not catalog categories and not popularity
 * rankings. Each shortcut is an exact directory query. The matcher below uses
 * real category ids plus description checks measured on the 9 December 2026
 * catalog (949 entries). Editing the query leaves the shortcut and uses
 * ordinary search, so every match can still be browsed.
 *
 * A GitHub repository, a passing mention of "code", or the word "video" inside
 * an unrelated agent skill is not enough.
 */

const blob = (tool) => `${tool?.name || ""} ${tool?.shortDescription || ""} ${tool?.description || ""}`;

function inCategories(tool, ids) {
  return ids.includes(tool?.category);
}

/**
 * @param {object} tool
 * @param {{ categories?: string[], also?: (tool: object, text: string) => boolean, drop?: (tool: object, text: string) => boolean, requireText?: RegExp, rank?: (tool: object, text: string) => number }} rule
 */
function matchTask(tool, rule) {
  const text = blob(tool);
  const inCat = inCategories(tool, rule.categories || []);
  const also = rule.also?.(tool, text) === true;
  if (!inCat && !also) return { match: false, score: 0 };
  if (rule.requireText && !rule.requireText.test(text)) return { match: false, score: 0 };
  if (rule.drop?.(tool, text)) return { match: false, score: 0 };
  return { match: true, score: (inCat ? 40 : 28) + (rule.rank?.(tool, text) || 0) };
}

export const TASK_SHORTCUTS = [
  {
    id: "images",
    label: "Create images",
    query: "create images",
    note: "Image generation and image editing. Image search and image analysis stay out.",
    match(tool) {
      return matchTask(tool, {
        categories: ["image-generation"],
        also: (entry, text) => entry.category === "creative" && /\b(photo|image|background)\b/i.test(text) && /\b(edit|editor|remov|generat|mask)\b/i.test(text),
        drop: (_entry, text) => /\b(image search|find your photos|semantic image search)\b/i.test(text),
        rank: (_entry, text) => (/\b(generat|editor|edit)\b/i.test(text) ? 20 : 0) + (/\b(upscal|enhanc)\b/i.test(text) ? 4 : 0),
      });
    },
  },
  {
    id: "video",
    label: "Make videos",
    query: "make videos",
    note: "The video-generation and ai-video categories, including editors and generators. Other categories that merely mention video stay out.",
    match(tool) {
      return matchTask(tool, {
        categories: ["video-generation", "ai-video"],
        rank: (_entry, text) => (/\b(editor|editing)\b/i.test(text) ? 16 : 0) + (/\b(generat|text-to-video|image-to-video)\b/i.test(text) ? 8 : 0),
      });
    },
  },
  {
    id: "writing",
    label: "Write and edit",
    query: "write and edit",
    note: "The text-generation category, excluding detectors and plagiarism checkers that do not rewrite.",
    match(tool) {
      return matchTask(tool, {
        categories: ["text-generation"],
        drop: (_entry, text) => /\b(detect|plagiarism|checker)\b/i.test(text) && !/\b(rewrit|paraphras|grammar|editor)\b/i.test(text),
        rank: (_entry, text) => (/\b(writ|editor|rewrit|grammar|paraphras)\b/i.test(text) ? 12 : 0),
      });
    },
  },
  {
    id: "software",
    label: "Build software",
    query: "build software",
    note: "The coding and coding-agents categories. A description that only mentions code is not included.",
    match(tool) {
      return matchTask(tool, {
        categories: ["coding", "coding-agents"],
        rank: (_entry, text) => (/\b(code|developer|programming|app)\b/i.test(text) ? 6 : 0),
      });
    },
  },
  {
    id: "learning",
    label: "Learn and research",
    query: "learn and research",
    note: "Learning and tutorial entries inside Research & Learning. Search infrastructure and agent research tools stay out.",
    match(tool) {
      return matchTask(tool, {
        categories: ["research"],
        requireText: /\b(learn|tutor|tutorial|education|curriculum|lesson|study|from scratch|project-based|whiteboard|project ideas)\b/i,
        rank: (_entry, text) => (/\b(tutor|tutorial|learn|education)\b/i.test(text) ? 14 : 0),
      });
    },
  },
  {
    id: "automation",
    label: "Automate tasks",
    query: "automate tasks",
    note: "User-facing productivity tools about workflows, meetings, habits or inboxes. Developer agent frameworks stay out.",
    match(tool) {
      return matchTask(tool, {
        categories: ["productivity"],
        requireText: /\b(automat\w*|workflows?|meeting notes|habits?|inbox|schedul\w*)\b/i,
        drop: (_entry, text) => /\b(claude code|codex|cursor|mcp server|coding agent)\b/i.test(text),
      });
    },
  },
];

/** The shortcut whose query is exactly the current text, if any. */
export function activeTaskId(query) {
  const text = String(query || "").trim().toLowerCase();
  if (!text) return "";
  return TASK_SHORTCUTS.find((task) => task.query === text)?.id || "";
}

/** Exact-query task profile, or null when the visitor is using ordinary search. */
export function taskByQuery(query) {
  const text = String(query || "").trim().toLowerCase();
  if (!text) return null;
  return TASK_SHORTCUTS.find((task) => task.query === text) || null;
}
