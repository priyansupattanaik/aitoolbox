import { ChevronLeft, ChevronRight } from "lucide-react";

/** A short window of page numbers: first, last, and the current page ± 1. */
function pageWindow(page, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const numbers = [1];
  const start = Math.max(2, page - 2);
  const end = Math.min(totalPages - 1, page + 2);
  if (start > 2) numbers.push("gap");
  for (let n = start; n <= end; n += 1) numbers.push(n);
  if (end < totalPages - 1) numbers.push("gap");
  numbers.push(totalPages);
  return numbers;
}

/**
 * Compact page controls for the directory. Hidden when the result set is one page.
 *
 * @param {{ page: number, totalPages: number, onPage: (page: number) => void }} props
 */
export function DirectoryPagination({ page, totalPages, onPage }) {
  if (totalPages <= 1) return null;
  const numbers = pageWindow(page, totalPages);

  return (
    <nav className="pager" aria-label="Directory pages">
      <button type="button" disabled={page <= 1} aria-label="Previous page" onClick={() => onPage(page - 1)}>
        <ChevronLeft size={12} aria-hidden="true" strokeWidth={1.75} />
        Prev
      </button>
      <span className="info">page {page} / {totalPages}</span>
      <button type="button" disabled={page >= totalPages} aria-label="Next page" onClick={() => onPage(page + 1)}>
        Next
        <ChevronRight size={12} aria-hidden="true" strokeWidth={1.75} />
      </button>
      <span className="pages">
        {numbers.map((item, i) =>
          item === "gap" ? (
            <span className="gap" key={`gap-${i}`} aria-hidden="true">…</span>
          ) : (
            <button
              key={item}
              type="button"
              aria-label={`Page ${item}`}
              aria-current={item === page ? "page" : undefined}
              onClick={() => onPage(item)}
            >
              {item}
            </button>
          )
        )}
      </span>
    </nav>
  );
}
