import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { EDITORS_PICK_ID } from "../../utils/summary.js";
import { groupCategories } from "../../utils/categoryGroups.js";
import { normalizeQueryText } from "../../utils/search.js";

/**
 * Category access with progressive disclosure: the default row shows only the
 * current selection plus one "Browse all categories" action. Every real
 * category stays reachable in the browser, grouped by use and searchable.
 * Editor's Pick is shown as a curated collection, never counted as a category.
 */
export function CategoryNav({ categories, activeCategory, onSelectCategory, totalTools, disabled = false }) {
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState("");
  const triggerRef = useRef(null);
  const searchRef = useRef(null);
  const panelId = useId();

  const real = (categories || []).filter((c) => c.id !== EDITORS_PICK_ID);
  const pick = (categories || []).find((c) => c.id === EDITORS_PICK_ID);
  const activeMeta = (categories || []).find((c) => c.id === activeCategory);
  const allCount = totalTools ?? 0;

  useEffect(() => {
    if (!expanded) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") {
        setExpanded(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    const timer = window.setTimeout(() => searchRef.current?.focus(), 30);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
    };
  }, [expanded]);

  const visible = useMemo(() => {
    const text = normalizeQueryText(filter);
    if (!text) return real;
    return real.filter((category) => normalizeQueryText(`${category.name} ${category.description}`).includes(text));
  }, [filter, real]);

  const groups = useMemo(() => groupCategories(visible), [visible]);
  const grouped = groups.reduce((sum, group) => sum + group.items.length, 0);
  const ungrouped = grouped === 0 ? visible : [];

  const handleSelect = (id) => {
    if (disabled) return;
    onSelectCategory?.(id);
    setExpanded(false);
    setFilter("");
    triggerRef.current?.focus();
  };

  const chipClass = (active) =>
    active
      ? "bg-brand-blue-dim border border-brand-blue-border text-on-brand-blue-dim"
      : "bg-surface border border-transparent text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated";

  const matrixButtonClass = (active) =>
    active
      ? "bg-brand-blue-dim border border-brand-blue-border text-on-brand-blue-dim"
      : "bg-surface-elevated border border-border-hairline text-on-surface-muted hover:text-on-surface hover:border-border-strong";

  const item = (category) => (
    <button
      key={category.id}
      type="button"
      disabled={disabled}
      aria-pressed={activeCategory === category.id}
      onClick={() => handleSelect(category.id)}
      className={`flex items-center justify-between gap-sm px-md py-sm rounded-sm font-label text-label-sm text-left transition-colors duration-120 ${matrixButtonClass(activeCategory === category.id)}`}
    >
      <span className="truncate">{category.name}</span>
      <span
        className={`font-mono text-mono-sm tabular-nums shrink-0 ${
          activeCategory === category.id ? "text-on-brand-blue-dim" : "text-on-surface-subtle"
        }`}
      >
        {category.count}
      </span>
    </button>
  );

  return (
    <section aria-label="Filter by category" className="py-md border-b border-border-hairline">
      <div className="flex items-center justify-between gap-sm">
        <div className="flex items-center gap-xs overflow-x-auto no-scrollbar py-xs flex-1 min-w-0">
          <button
            type="button"
            disabled={disabled}
            aria-pressed={activeCategory === "all"}
            onClick={() => handleSelect("all")}
            className={`inline-flex items-center gap-xs px-md py-xs rounded-full font-label text-label-sm whitespace-nowrap shrink-0 transition-colors duration-120 ${chipClass(activeCategory === "all")}`}
          >
            <span>All tools</span>
            <span className={`font-mono text-mono-sm tabular-nums ${activeCategory === "all" ? "text-on-brand-blue-dim" : "text-on-surface-subtle"}`}>
              {allCount}
            </span>
          </button>

          {activeMeta && activeCategory !== "all" && (
            <button
              type="button"
              disabled={disabled}
              aria-pressed="true"
              onClick={() => setExpanded((v) => !v)}
              className={`inline-flex items-center gap-xs px-md py-xs rounded-full font-label text-label-sm whitespace-nowrap shrink-0 transition-colors duration-120 ${chipClass(true)}`}
            >
              <span>{activeMeta.name}</span>
              <span className="font-mono text-mono-sm tabular-nums text-on-brand-blue-dim">{activeMeta.count}</span>
            </button>
          )}

          {pick && (
            <button
              type="button"
              disabled={disabled}
              aria-pressed={activeCategory === EDITORS_PICK_ID}
              onClick={() => handleSelect(EDITORS_PICK_ID)}
              className={`inline-flex items-center gap-xs px-md py-xs rounded-full font-label text-label-sm whitespace-nowrap shrink-0 transition-colors duration-120 ${chipClass(activeCategory === EDITORS_PICK_ID)}`}
            >
              <span>Editor's Picks</span>
              <span
                className={`font-mono text-mono-sm tabular-nums ${
                  activeCategory === EDITORS_PICK_ID ? "text-on-brand-blue-dim" : "text-on-surface-subtle"
                }`}
              >
                {pick.count}
              </span>
            </button>
          )}
        </div>

        <button
          ref={triggerRef}
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-surface-container border border-border-hairline text-on-surface-muted hover:text-on-surface hover:border-border-strong font-label text-label-sm shrink-0 transition-colors duration-120"
        >
          <span className="hidden sm:inline">Browse all {real.length} categories</span>
          <span className="sm:hidden">Categories</span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" /> : <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />}
        </button>
      </div>

      {expanded && (
        <div id={panelId} className="animate-panel mt-md pt-md border-t border-border-hairline flex flex-col gap-md">
          <div className="relative flex items-center w-full bg-surface-elevated border border-border-hairline rounded-md focus-within:border-brand-blue sm:max-w-[384px]">
            <Search className="w-4 h-4 text-on-surface-subtle ml-md shrink-0" aria-hidden="true" />
            <label htmlFor={`${panelId}-filter`} className="sr-only">
              Find a category
            </label>
            <input
              ref={searchRef}
              id={`${panelId}-filter`}
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Find a category…"
              className="flex-1 min-w-0 bg-transparent border-0 px-sm py-sm font-body text-body-md text-on-surface placeholder:text-on-surface-subtle focus:ring-0 focus:outline-none"
            />
            {filter && (
              <button
                type="button"
                aria-label="Clear category search"
                onClick={() => {
                  setFilter("");
                  searchRef.current?.focus();
                }}
                className="w-8 h-8 mr-xs inline-flex items-center justify-center rounded-sm text-on-surface-muted hover:text-on-surface"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-xs">
            <button
              type="button"
              aria-pressed={activeCategory === "all"}
              onClick={() => handleSelect("all")}
              className={`px-md py-xs rounded-full font-label text-label-sm ${chipClass(activeCategory === "all")}`}
            >
              All tools <span className="font-mono tabular-nums">{allCount}</span>
            </button>
            {pick && (
              <button
                type="button"
                aria-pressed={activeCategory === EDITORS_PICK_ID}
                onClick={() => handleSelect(EDITORS_PICK_ID)}
                className={`px-md py-xs rounded-full font-label text-label-sm ${chipClass(activeCategory === EDITORS_PICK_ID)}`}
              >
                Editor's Picks <span className="font-mono tabular-nums">{pick.count}</span>
              </button>
            )}
          </div>

          {visible.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-muted">No category matches “{filter}”.</p>
          ) : (
            <div className="flex flex-col gap-lg">
              {groups.map((group) => (
                <div key={group.label}>
                  <div className="font-mono text-mono-sm text-on-surface-subtle uppercase mb-sm">{group.label}</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-xs">{group.items.map(item)}</div>
                </div>
              ))}
              {ungrouped.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-xs">{ungrouped.map(item)}</div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
