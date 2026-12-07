import React from "react";
import { useCatalog } from "./hooks/useCatalog.js";
import { useCatalogDirectory } from "./hooks/useCatalogDirectory.js";
import { Header } from "./components/layout/Header.jsx";
import { Footer } from "./components/layout/Footer.jsx";
import { SearchBar } from "./components/hero/SearchBar.jsx";
import { AskAI } from "./components/hero/AskAI.jsx";
import { CategoryNav } from "./components/filters/CategoryNav.jsx";
import { SortSelect } from "./components/filters/SortSelect.jsx";
import { MobileCategoryDrawer } from "./components/filters/MobileCategoryDrawer.jsx";
import { RecentlyAdded } from "./components/tools/RecentlyAdded.jsx";
import { ToolCard } from "./components/tools/ToolCard.jsx";
import { DirectoryPagination } from "./components/tools/DirectoryPagination.jsx";
import { EmptyState } from "./components/common/EmptyState.jsx";
import { CatalogError } from "./components/common/CatalogError.jsx";
import { ErrorBoundary } from "./components/common/ErrorBoundary.jsx";
import { rangeLabel } from "./utils/pagination.js";
import { EDITORS_PICK_ID, latestAddedDate } from "./utils/summary.js";

export default function App() {
  const { catalog, loading, refreshing, error, syncedAt, reloadCatalog, refreshCatalog } = useCatalog();
  const {
    query, setQuery, activeCategory, selectCategory, sortId, setSortId,
    categories, activeCategoryMeta, allTools, filteredTools, visibleTools,
    page, totalPages, startIndex, endIndex, showAll, goToPage, resetDiscovery, setListMode, pageSize,
  } = useCatalogDirectory(catalog);

  const [mode, setMode] = React.useState("search"); // "search" | "ai"
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [askActive, setAskActive] = React.useState(false);

  const reset = () => {
    resetDiscovery();
    setMode("search");
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const handleAskAI = () => {
    setMode("ai");
    // bring input into view
    setTimeout(() => {
      const el = document.getElementById("ask-ai-input") || document.querySelector("#ask-panel input");
      el?.focus?.();
      el?.scrollIntoView?.({ behavior: "smooth", block: "center" });
    }, 50);
  };

  const handleViewAllNewest = () => {
    selectCategory("all");
    setSortId("newest");
    setListMode(false);
    goToPage(1);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  if (!loading && !catalog) return <CatalogError message={error} onRetry={reloadCatalog} />;

  const ready = Boolean(catalog);
  const totalTools = ready ? allTools.length : null;
  const realCategoryCount = ready ? categories.filter((c) => c.id !== EDITORS_PICK_ID).length : null;
  const latestAdded = ready ? latestAddedDate(allTools) : "";
  const trimmedQuery = query.trim();
  const directoryTitle = trimmedQuery
    ? `Search: “${trimmedQuery}”`
    : activeCategoryMeta?.name || "All Resources";
  const resultsLabel = ready
    ? rangeLabel({ total: filteredTools.length, startIndex, endIndex, query: trimmedQuery, showAll, pageSize })
    : "Loading…";

  const isUnfilteredAll = activeCategory === "all" && !trimmedQuery;
  const showSpotlight = ready && isUnfilteredAll && !showAll && visibleTools.length >= 3;
  const spotlightItems = showSpotlight ? visibleTools.slice(0, 3) : [];
  const indexItems = showSpotlight ? visibleTools.slice(3) : visibleTools;

  const showModeToggle = ready && filteredTools.length > pageSize;

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-surface">
        <a className="skip-link" href="#directory">Skip to tools</a>
        <Header
          totalTools={totalTools}
          totalCategories={realCategoryCount}
          onBrandClick={reset}
          onAskAI={handleAskAI}
          onCategoryDrawer={() => setDrawerOpen(true)}
        />

        <main className="flex-1 max-w-[1440px] w-full mx-auto px-lg sm:px-xl lg:px-2xl">
          {/* Masthead */}
          <section className="py-2xl border-b border-border-hairline grid grid-cols-1 lg:grid-cols-12 gap-2xl items-start">
            <div className="lg:col-span-7 flex flex-col gap-xl">
              <div>
                <h1 className="font-display text-display-md-mobile lg:text-display-md text-on-surface text-balance">
                  {totalTools != null
                    ? `${totalTools} AI tools, agent frameworks, and developer resources.`
                    : "Loading AI tools, agent frameworks, and developer resources."}
                </h1>
                <p className="font-body text-body-md text-on-surface-muted mt-sm max-w-prose text-pretty">
                  One structured index across GitHub, research labs, and independent studios. Freely accessible and continuously updated.
                </p>
              </div>

              <div className="flex flex-col gap-md">
                {/* Mode switcher */}
                <div className="inline-flex self-start p-xs rounded-md bg-surface-elevated border border-border-hairline" role="tablist" aria-label="Discovery mode">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "search"}
                    onClick={() => setMode("search")}
                    className={
                      mode === "search"
                        ? "px-lg py-xs rounded-sm font-label text-label-md bg-surface-container-high text-on-surface transition-colors duration-120"
                        : "px-lg py-xs rounded-sm font-label text-label-md text-on-surface-muted hover:text-on-surface transition-colors duration-120"
                    }
                  >
                    Search Directory
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "ai"}
                    onClick={() => setMode("ai")}
                    className={
                      mode === "ai"
                        ? "inline-flex items-center gap-xs px-lg py-xs rounded-sm font-label text-label-md bg-surface-container-high text-on-surface transition-colors duration-120"
                        : "inline-flex items-center gap-xs px-lg py-xs rounded-sm font-label text-label-md text-on-surface-muted hover:text-on-surface transition-colors duration-120"
                    }
                  >
                    <span className="inline-flex items-center gap-xs">
                      <svg className="w-3.5 h-3.5 text-brand-blue" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <polyline points="4 17 10 11 4 5" />
                        <line x1="12" y1="19" x2="20" y2="19" />
                      </svg>
                      Ask AI
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface-subtle ml-xs hidden sm:inline">NIM</span>
                  </button>
                </div>

                {/* Search panel */}
                {mode === "search" && (
                  <div>
                    <SearchBar query={query} setQuery={setQuery} disabled={!ready} totalTools={totalTools} />
                  </div>
                )}

                {/* Ask AI panel */}
                {mode === "ai" && (
                  <AskAI
                    tools={allTools}
                    available={ready}
                    onActiveChange={setAskActive}
                    open={true}
                    panelId="ask-panel"
                  />
                )}
              </div>
            </div>

            {/* Recently added ledger */}
            <div className="lg:col-span-5 hidden lg:block">
              {ready && <RecentlyAdded tools={allTools} onViewAllNewest={handleViewAllNewest} variant="ledger" />}
            </div>
          </section>

          {/* Mobile recently added strip */}
          {ready && (
            <div className="lg:hidden mt-lg">
              <RecentlyAdded tools={allTools} onViewAllNewest={handleViewAllNewest} variant="strip" />
            </div>
          )}

          {/* Category navigation */}
          {ready && (
            <CategoryNav
              categories={categories}
              activeCategory={activeCategory}
              onSelectCategory={selectCategory}
              totalTools={totalTools}
              disabled={!ready}
            />
          )}

          {/* Directory controls */}
          {ready && (
            <div className="py-lg flex flex-col sm:flex-row sm:items-center justify-between gap-md border-b border-border-hairline">
              <div className="flex flex-wrap items-baseline gap-md">
                <h2 id="directory-title" className="font-headline text-headline-md text-on-surface" tabIndex={-1}>
                  {directoryTitle}
                </h2>
                <span id="results-count" className="font-mono text-mono-sm text-on-surface-subtle tabular-nums" aria-live="polite">
                  {resultsLabel}
                </span>
              </div>

              <div className="flex items-center gap-md flex-wrap">
                {showModeToggle && (
                  <button
                    type="button"
                    className="inline-flex items-center justify-center px-md py-xs rounded-md bg-surface-container border border-border-hairline text-on-surface font-label text-label-sm transition-colors duration-120 hover:bg-surface-container-high hover:border-border-strong"
                    onClick={() => setListMode(!showAll)}
                  >
                    {showAll ? "Paginate" : `Show all ${filteredTools.length}`}
                  </button>
                )}
                <SortSelect value={sortId} onChange={setSortId} disabled={!ready} />
              </div>
            </div>
          )}

          {/* Spotlight + index */}
          <div id="directory" className="py-lg">
            {!ready ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-0 border-b border-border-hairline">
                {Array.from({ length: 3 }, (_, i) => (
                  <div key={i} className="p-xl bg-surface-elevated animate-pulse h-48" />
                ))}
              </div>
            ) : filteredTools.length === 0 ? (
              <EmptyState query={query} onReset={reset} onAskAI={() => setMode("ai")} />
            ) : (
              <>
                {showSpotlight && (
                  <section aria-label="Featured resources" className="grid grid-cols-1 md:grid-cols-3 border-b border-border-hairline md:divide-x divide-y md:divide-y-0 divide-border-hairline">
                    {spotlightItems.map((tool) => (
                      <ToolCard key={`spot-${tool.index}-${tool.id}`} tool={tool} variant="spotlight" />
                    ))}
                  </section>
                )}

                <section aria-label="Directory index">
                  <ul className="grid grid-cols-1 md:grid-cols-2 border-b border-border-hairline">
                    {indexItems.map((tool, idx) => (
                      <ToolCard
                        key={`${tool.index}-${tool.id}`}
                        tool={tool}
                        variant="entry"
                        className={idx % 2 === 1 ? "md:border-l md:border-border-hairline" : ""}
                      />
                    ))}
                  </ul>
                </section>

                {!showAll && (
                  <DirectoryPagination page={page} totalPages={totalPages} onPage={goToPage} />
                )}
              </>
            )}
          </div>
        </main>

        <Footer totalTools={totalTools} totalCategories={realCategoryCount} />

        <MobileCategoryDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          categories={categories}
          activeCategory={activeCategory}
          onSelectCategory={selectCategory}
          totalTools={totalTools}
        />
      </div>
    </ErrorBoundary>
  );
}