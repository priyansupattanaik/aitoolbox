export function Footer({ totalTools, totalCategories }) {
  return (
    <footer className="border-t border-border-hairline">
      <div className="max-w-[1440px] mx-auto px-lg sm:px-xl lg:px-2xl py-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-xs sm:gap-md">
          <span className="font-headline text-title-sm text-on-surface shrink-0 whitespace-nowrap">AI ToolBox</span>
          <span className="font-mono text-mono-sm text-on-surface-subtle">Catalog synced via Google Sheets · Ask AI via NVIDIA NIM</span>
        </div>
        <span className="font-mono text-mono-sm text-on-surface-subtle tabular-nums">
          {totalTools != null ? `${totalTools} resources` : "…"} · Freely accessible
        </span>
      </div>
    </footer>
  );
}