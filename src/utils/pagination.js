export const PAGE_SIZE = 24;

/**
 * Page slice of an already filtered and sorted list.
 * The input array is not copied or mutated.
 */
export function paginate(items, page, pageSize = PAGE_SIZE) {
  const list = Array.isArray(items) ? items : [];
  const total = list.length;
  const totalPages = Math.ceil(total / pageSize);
  const safePage = Math.min(Math.max(Number(page) || 1, 1), Math.max(totalPages, 1));
  const startIndex = total === 0 ? 0 : (safePage - 1) * pageSize;
  const visible = total === 0 ? [] : list.slice(startIndex, startIndex + pageSize);
  return {
    pageSize,
    total,
    totalPages,
    safePage: total === 0 ? 1 : safePage,
    startIndex,
    endIndex: startIndex + visible.length,
    visible,
  };
}

/** Result metadata. Counts describe the full filtered list, not the mounted page. */
export function rangeLabel({ total, startIndex = 0, endIndex = 0, query = "", showAll = false, pageSize = PAGE_SIZE }) {
  const trimmed = String(query || "").trim();
  const matching = trimmed ? " matching" : "";
  const word = total === 1 ? "tool" : "tools";
  if (total === 0) return `0${matching} tools`;
  const spansPages = !showAll && total > pageSize;
  if (!spansPages) {
    if (showAll && total > pageSize) return `Showing 1–${total} of ${total}${matching} ${word}`;
    return `${total}${matching} ${word}`;
  }
  return `Showing ${startIndex + 1}–${endIndex} of ${total}${matching} ${word}`;
}
