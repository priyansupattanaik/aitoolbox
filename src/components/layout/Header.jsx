import { Terminal } from "lucide-react";

import { Layers } from "lucide-react";

export function Header({
  totalTools,
  totalCategories,
  onBrandClick,
  onAskAI,
  onCategoryDrawer,
  askActive = false,
}) {
  return (
    <header className="sticky top-0 z-30 bg-surface border-b border-border-hairline">
      <div className="max-w-[1440px] mx-auto px-lg sm:px-xl lg:px-2xl h-14 sm:h-16 flex items-center justify-between gap-sm sm:gap-lg">
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            onBrandClick?.();
          }}
          className="flex items-center gap-md shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue rounded-sm"
          aria-label="AI ToolBox home"
        >
          <svg width="24" height="24" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className="shrink-0 w-6 h-6 sm:w-7 sm:h-7">
            <rect className="logo-sq-a" x="3" y="3" width="14" height="14" rx="4" fill="#0A84FF" fillOpacity="0.92" />
            <rect className="logo-sq-b" x="11" y="11" width="14" height="14" rx="4" fill="#0A84FF" fillOpacity="0.58" stroke="#000000" strokeWidth="1.2" />
          </svg>
          <span className="font-headline text-title-md text-on-surface whitespace-nowrap">AI ToolBox</span>
        </a>

        <div className="flex items-center gap-lg shrink-0">
          <span className="hidden md:inline-flex items-center gap-sm font-mono text-mono-sm text-on-surface-subtle tabular-nums">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-blue" aria-hidden="true" />
            {totalTools != null ? `${totalTools} resources` : "Loading…"} · {totalCategories != null ? `${totalCategories} categories` : "…"}
          </span>
          <button
            type="button"
            onClick={onAskAI}
            className="inline-flex items-center justify-center gap-sm px-lg py-sm rounded-md bg-brand-blue-dim border border-brand-blue-border text-on-brand-blue-dim font-label text-label-md transition-colors duration-120 hover:bg-brand-blue hover:text-on-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <Terminal className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Ask AI</span>
          </button>
          <button
            type="button"
            onClick={onCategoryDrawer}
            aria-label="Browse all categories"
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-container border border-border-hairline text-on-surface"
          >
            <Layers className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}