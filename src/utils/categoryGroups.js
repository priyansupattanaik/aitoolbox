/**
 * Canonical presentation order for the category rail and the mobile pills.
 * Matching is by category name; categories that are not named here keep their
 * real data and are appended to "Work & product" so nothing is dropped.
 */
export const RAIL_GROUPS = [
  {
    label: "Agents & engineering",
    names: ["Agent Harnesses", "Agent Skills", "Coding", "ML Infra & Models", "Security & OSINT", "Memory & RAG"],
  },
  {
    label: "Media & creation",
    names: ["Video Generation", "Audio & Speech", "Creative", "Text Generation", "Image Generation"],
  },
  {
    label: "Work & product",
    names: ["Productivity", "UI/UX Design", "UI Components", "Research & Learning", "Agent Tools", "Software Downloads", "Privacy & Security", "AI", "File Sharing"],
  },
];

/**
 * @param {Array<{ id: string, name: string, count: number }>} categories
 * @returns {Array<{ label: string, items: Array<object> }>}
 */
export function groupCategories(categories) {
  const pool = new Map((Array.isArray(categories) ? categories : []).map((c) => [c.name, c]));
  const used = new Set();

  const groups = RAIL_GROUPS.map((group) => {
    const items = [];
    for (const name of group.names) {
      const category = pool.get(name);
      if (!category) continue;
      used.add(category.id);
      items.push(category);
    }
    return { label: group.label, items };
  });

  const leftovers = (Array.isArray(categories) ? categories : []).filter((c) => !used.has(c.id));
  const work = groups[groups.length - 1];
  for (const category of leftovers) work.items.push(category);

  return groups.filter((group) => group.items.length > 0);
}
