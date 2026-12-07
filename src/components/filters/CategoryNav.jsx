import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { EDITORS_PICK_ID } from "../../utils/summary.js";

export function CategoryNav({ categories, activeCategory, onSelectCategory, totalTools, disabled = false }) {
  const [expanded, setExpanded] = useState(false);
  const real = (categories || []).filter((c) => c.id !== EDITORS_PICK_ID);
  const pick = (categories || []).find((c) => c.id === EDITORS_PICK_ID);
  const ordered = [...real]; // already sorted? keep
  const primary = [{ id: "all", name: "All Resources", count: totalTools ?? 0 }, ...ordered.slice(0, 6)];
  // ensure "all" count uses totalTools; if categories includes all? handle
  const allCount = totalTools ?? (categories?.find((c) => c.id === "all")?.count ?? 0);
  const primaryList = [
    { id: "all", name: "All Resources", count: allCount },
    ...ordered.slice(0, 6).map((c) => ({ id: c.id, name: c.name, count: c.count })),
  ];

  const totalCats = (categories || []).filter((c) => c.id !== EDITORS_PICK_ID).length + (pick ? 1 : 0);

  const isActive = (id) => activeCategory === id;

  const buttonClass = (active) =>
    active
      ? "bg-brand-blue-dim border border-brand-blue-border text-on-brand-blue-dim"
      : "bg-surface border border-transparent text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated";

  const matrixButtonClass = (active) =>
    active
      ? "bg-brand-blue-dim border border-brand-blue-border text-on-brand-blue-dim"
      : "bg-surface-elevated border border-border-hairline text-on-surface-muted hover:text-on-surface hover:border-border-strong";

  const handleSelect = (id) => {
    if (disabled) return;
    onSelectCategory?.(id);
    setExpanded(false);
  };

  return (
    <section aria-label="Category filter" className="py-lg border-b border-border-hairline">
      <div className="flex items-center justify-between gap-md">
        <div className="flex items-center gap-xs overflow-x-auto no-scrollbar py-xs flex-1 min-w-0">
          {primaryList.map((cat) => (
            <button
              key={cat.id}
              type="button"
              disabled={disabled}
              aria-pressed={isActive(cat.id)}
              onClick={() => handleSelect(cat.id)}
              className={`inline-flex items-center gap-xs px-md py-xs rounded-sm font-label text-label-sm whitespace-nowrap shrink-0 transition-colors duration-120 ${buttonClass(isActive(cat.id))}`}
            >
              <span>{cat.name}</span>
              <span className={`font-mono text-mono-sm tabular-nums ${isActive(cat.id) ? "text-on-brand-blue-dim" : "text-on-surface-subtle"}`}>
                {cat.count}
              </span>
            </button>
          ))}
          {pick && (
            <button
              type="button"
              disabled={disabled}
              aria-pressed={isActive(EDITORS_PICK_ID)}
              onClick={() => handleSelect(EDITORS_PICK_ID)}
              className={`inline-flex items-center gap-xs px-md py-xs rounded-sm font-label text-label-sm whitespace-nowrap shrink-0 transition-colors duration-120 ${buttonClass(isActive(EDITORS_PICK_ID))}`}
            >
              <span>Editor's Pick</span>
              <span className={`font-mono text-mono-sm tabular-nums ${isActive(EDITORS_PICK_ID) ? "text-on-brand-blue-dim" : "text-on-surface-subtle"}`}>
                {pick.count}
              </span>
            </button>
          )}
        </div>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls="all-categories-matrix"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-xs px-md py-xs rounded-sm bg-surface-container border border-border-hairline text-on-surface-muted hover:text-on-surface hover:border-border-strong font-label text-label-sm shrink-0 transition-colors duration-120"
        >
          <span>All {totalCats} categories</span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" /> : <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />}
        </button>
      </div>

      {expanded && (
        <div
          id="all-categories-matrix"
          className="mt-lg pt-lg border-t border-border-hairline grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-xs"
        >
          <button
            type="button"
            disabled={disabled}
            aria-pressed={isActive("all")}
            onClick={() => handleSelect("all")}
            className={`flex items-center justify-between gap-sm px-md py-sm rounded-sm font-label text-label-sm text-left transition-colors duration-120 ${matrixButtonClass(isActive("all"))}`}
          >
            <span className="truncate">All Resources</span>
            <span className={`font-mono text-mono-sm tabular-nums ${isActive("all") ? "text-on-brand-blue-dim" : "text-on-surface-subtle"}`}>
              {allCount}
            </span>
          </button>
          {pick && (
            <button
              type="button"
              disabled={disabled}
              aria-pressed={isActive(EDITORS_PICK_ID)}
              onClick={() => handleSelect(EDITORS_PICK_ID)}
              className={`flex items-center justify-between gap-sm px-md py-sm rounded-sm font-label text-label-sm text-left transition-colors duration-120 ${matrixButtonClass(isActive(EDITORS_PICK_ID))}`}
            >
              <span className="truncate">Editor's Pick</span>
              <span className={`font-mono text-mono-sm tabular-nums ${isActive(EDITORS_PICK_ID) ? "text-on-brand-blue-dim" : "text-on-surface-subtle"}`}>
                {pick.count}
              </span>
            </button>
          )}
          {ordered.map((cat) => (
            <button
              key={cat.id}
              type="button"
              disabled={disabled}
              aria-pressed={isActive(cat.id)}
              onClick={() => handleSelect(cat.id)}
              className={`flex items-center justify-between gap-sm px-md py-sm rounded-sm font-label text-label-sm text-left transition-colors duration-120 ${matrixButtonClass(isActive(cat.id))}`}
            >
              <span className="truncate">{cat.name}</span>
              <span className={`font-mono text-mono-sm tabular-nums ${isActive(cat.id) ? "text-on-brand-blue-dim" : "text-on-surface-subtle"}`}>
                {cat.count}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}