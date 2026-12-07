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
          <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className="shrink-0 w-6 h-6 sm:w-7 sm:h-7">
            <style>{`
              rect{transform-box:fill-box;transform-origin:center}
              .logo-a{animation:logo-a 2.8s infinite cubic-bezier(.65,0,.35,1)}
              .logo-b{animation:logo-b 2.8s infinite cubic-bezier(.65,0,.35,1)}
              @keyframes logo-a{0%,15%{transform:none;opacity:.35}45%,65%{transform:translate(7px,-3px);opacity:1}95%,100%{transform:none;opacity:.35}}
              @keyframes logo-b{0%,15%{transform:none;opacity:1}45%,65%{transform:translate(-7px,3px);opacity:.35}95%,100%{transform:none;opacity:1}}
              @media (prefers-reduced-motion:reduce){.logo-a,.logo-b{animation:none}}
            `}</style>
            <rect className="logo-a" x="4" y="9" width="17" height="17" rx="5" fill="#0a84ff" opacity="0.35" />
            <rect className="logo-b" x="11" y="6" width="17" height="17" rx="5" fill="#0a84ff" />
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