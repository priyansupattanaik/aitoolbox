import { ChevronLeft, ChevronRight } from "lucide-react";

function pageRange(current, total) {
  const pages = [];
  if (total <= 7) {
    for (let i = 1; i <= total; i++) pages.push(i);
    return pages;
  }
  pages.push(1);
  if (current > 3) pages.push("gap");
  for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) pages.push(i);
  if (current < total - 2) pages.push("gap");
  pages.push(total);
  return pages;
}

export function DirectoryPagination({ page, totalPages, onPage }) {
  const safeTotal = Math.max(1, totalPages || 1);
  const safePage = Math.min(Math.max(1, page || 1), safeTotal);
  const range = pageRange(safePage, safeTotal);

  return (
    <nav aria-label="Directory pagination" className="py-2xl flex flex-col sm:flex-row items-center justify-between gap-lg">
      {/* Mobile compact */}
      <div className="flex sm:hidden items-center justify-between w-full gap-sm">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPage(safePage - 1)}
          aria-label="Previous page"
          className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-elevated border border-border-hairline text-on-surface-subtle disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>
        <span className="font-mono text-mono-sm text-on-surface tabular-nums">
          Page {safePage} of {safeTotal}
        </span>
        <button
          type="button"
          disabled={safePage >= safeTotal}
          onClick={() => onPage(safePage + 1)}
          aria-label="Next page"
          className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-container border border-border-hairline text-on-surface disabled:cursor-not-allowed"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Desktop */}
      <span className="hidden sm:inline font-mono text-mono-sm text-on-surface-subtle tabular-nums">
        Page {safePage} of {safeTotal} · 24 tools per page
      </span>
      <div className="hidden sm:flex flex-wrap items-center justify-center gap-xs">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPage(safePage - 1)}
          className="inline-flex items-center gap-xs px-md py-sm rounded-md bg-surface-elevated border border-border-hairline text-on-surface-subtle font-label text-label-sm disabled:cursor-not-allowed hover:text-on-surface"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          <span>Previous</span>
        </button>
        {range.map((p, idx) =>
          p === "gap" ? (
            <span key={`gap-${idx}`} className="px-sm font-mono text-mono-sm text-on-surface-subtle">…</span>
          ) : (
            <button
              key={p}
              type="button"
              aria-current={p === safePage ? "page" : undefined}
              onClick={() => onPage(p)}
              className={
                p === safePage
                  ? "w-9 h-9 rounded-md bg-brand-blue text-on-brand-blue font-mono text-mono-sm tabular-nums"
                  : "w-9 h-9 rounded-md bg-surface-container border border-border-hairline text-on-surface-muted font-mono text-mono-sm tabular-nums hover:text-on-surface"
              }
            >
              {p}
            </button>
          )
        )}
        <button
          type="button"
          disabled={safePage >= safeTotal}
          onClick={() => onPage(safePage + 1)}
          className="inline-flex items-center gap-xs px-md py-sm rounded-md bg-surface-container border border-border-hairline text-on-surface-muted font-label text-label-sm hover:text-on-surface hover:border-border-strong"
        >
          <span>Next</span>
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}