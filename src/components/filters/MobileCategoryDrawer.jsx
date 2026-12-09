import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { EDITORS_PICK_ID } from "../../utils/summary.js";

/**
 * Mobile category sheet. It locks the page scroll, moves focus into the sheet,
 * closes on Escape and returns focus to the button that opened it.
 */
export function MobileCategoryDrawer({ open, onClose, categories, activeCategory, onSelectCategory, totalTools }) {
  const panelRef = useRef(null);
  const returnFocusRef = useRef(null);
  const real = (categories || []).filter((c) => c.id !== EDITORS_PICK_ID);
  const pick = (categories || []).find((c) => c.id === EDITORS_PICK_ID);
  const allCount = totalTools ?? 0;

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    document.body.style.overflow = "hidden";
    returnFocusRef.current = previousFocus;

    const onKey = (event) => {
      if (event.key === "Escape") {
        onClose?.();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll("button:not([disabled])");
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    const timer = window.setTimeout(() => {
      panelRef.current?.querySelector("button")?.focus();
    }, 30);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
      const target = returnFocusRef.current;
      if (target && typeof target.focus === "function") target.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSelect = (id) => {
    onSelectCategory?.(id);
    onClose?.();
  };

  const itemClass = (active) =>
    active
      ? "bg-brand-blue-dim border border-brand-blue-border text-on-brand-blue-dim"
      : "bg-surface-elevated border border-border-hairline text-on-surface-muted hover:text-on-surface hover:border-border-strong";

  return (
    <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="All categories">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        className="absolute bottom-0 left-0 right-0 max-h-[80vh] bg-surface border-t border-border-hairline rounded-t-xl overflow-hidden flex flex-col animate-panel"
      >
        <div className="flex items-center justify-between px-lg py-md border-b border-border-hairline">
          <span className="font-headline text-title-md text-on-surface">
            All {real.length} categories
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close categories"
            className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-container border border-border-hairline text-on-surface"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto p-md flex flex-col gap-xs">
          <button
            type="button"
            aria-pressed={activeCategory === "all"}
            onClick={() => handleSelect("all")}
            className={`flex items-center justify-between gap-sm px-md py-sm rounded-sm font-label text-label-sm text-left transition-colors duration-120 ${itemClass(activeCategory === "all")}`}
          >
            <span className="truncate">All tools</span>
            <span className="font-mono text-mono-sm tabular-nums">{allCount}</span>
          </button>
          {pick && (
            <button
              type="button"
              aria-pressed={activeCategory === EDITORS_PICK_ID}
              onClick={() => handleSelect(EDITORS_PICK_ID)}
              className={`flex items-center justify-between gap-sm px-md py-sm rounded-sm font-label text-label-sm text-left transition-colors duration-120 ${itemClass(activeCategory === EDITORS_PICK_ID)}`}
            >
              <span className="truncate">Editor's Picks</span>
              <span className="font-mono text-mono-sm tabular-nums">{pick.count}</span>
            </button>
          )}
          {real.map((cat) => (
            <button
              key={cat.id}
              type="button"
              aria-pressed={activeCategory === cat.id}
              onClick={() => handleSelect(cat.id)}
              className={`flex items-center justify-between gap-sm px-md py-sm rounded-sm font-label text-label-sm text-left transition-colors duration-120 ${itemClass(activeCategory === cat.id)}`}
            >
              <span className="truncate">{cat.name}</span>
              <span className="font-mono text-mono-sm tabular-nums">{cat.count}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
