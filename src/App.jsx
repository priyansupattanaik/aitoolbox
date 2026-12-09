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
import { EDITORS_PICK_ID } from "./utils/summary.js";
import { TASK_SHORTCUTS, activeTaskId } from "./utils/tasks.js";
import { useAskAI } from "./hooks/useAskAI.js";

export default function App() {
  const { catalog, loading, error, reloadCatalog } = useCatalog();
  const {
    query, setQuery, activeCategory, selectCategory, sortId, setSortId,
    categories, activeCategoryMeta, allTools, filteredTools, visibleTools,
    page, totalPages, startIndex, endIndex, showAll, goToPage, resetDiscovery, setListMode, pageSize,
  } = useCatalogDirectory(catalog);

  const [mode, setMode] = React.useState("search"); // "search" | "ai"
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const ask = useAskAI();

  const focusElement = (selector) => {
    window.setTimeout(() => {
      const el = document.querySelector(selector);
      if (!el) return;
      el.focus?.();
      el.scrollIntoView?.({ behavior: "smooth", block: "center" });
    }, 50);
  };

  const reset = () => {
    resetDiscovery();
    setMode("search");
    ask.clear();
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  /** Header shortcut and empty-state recovery enter the same Ask AI mode. They do not submit. */
  const enterAskMode = (seedSource) => {
    if (typeof seedSource === "string") setQuery(seedSource);
    setMode("ai");
    focusElement("#search-input");
  };

  const handleUseSearch = (text) => {
    setMode("search");
    if (typeof text === "string") setQuery(text);
    focusElement("#search-input");
  };

  const handleTask = (task) => {
    if (mode !== "search") setMode("search");
    setQuery(task.query);
    focusElement("#directory-title");
  };

  const handleViewAllNewest = () => {
    resetDiscovery();
    setMode("search");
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
  const trimmedQuery = query.trim();
  const directoryTitle = trimmedQuery
    ? `Search: “${trimmedQuery}”`
    : activeCategoryMeta?.name || "All tools";
  const resultsLabel = ready
    ? rangeLabel({ total: filteredTools.length, startIndex, endIndex, query: trimmedQuery, showAll, pageSize })
    : "Loading…";

  const showModeToggle = ready && filteredTools.length > pageSize;
  const selectedTask = activeTaskId(query);

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-surface">
        <a className="skip-link" href="#directory">
          Skip to tools
        </a>

        <Header
          totalTools={totalTools}
          totalCategories={realCategoryCount}
          onBrandClick={reset}
          onAskAI={() => enterAskMode()}
          onCategoryDrawer={() => setDrawerOpen(true)}
          askActive={mode === "ai"}
        />

        <main className="flex-1 max-w-[1280px] w-full mx-auto px-lg sm:px-xl lg:px-2xl">
          {/* Discovery */}
          <section className="pt-md sm:pt-xl pb-md border-b border-border-hairline">
            <h1 className="font-display text-display-md-mobile lg:text-display-md text-on-surface text-balance">
              Find the right AI tool.
            </h1>

            <div className="mt-md flex flex-col gap-xs">
              <SearchBar
                query={query}
                setQuery={setQuery}
                disabled={!ready}
                mode={mode}
                onSwitchMode={(next) => {
                  setMode(next === "ai" ? "ai" : "search");
                  focusElement("#search-input");
                }}
                onSubmitAI={() => ask.submit(query)}
                onCancel={ask.cancel}
                loading={ask.status === "loading"}
              />
              <p id="search-hint" className="font-body text-body-sm text-on-surface-subtle">
                {mode === "ai"
                  ? "Ask AI runs when you press Find tools. Editing the text does not send a new request."
                  : "Search runs as you type."}
              </p>
            </div>

            {ready && mode === "search" && (
              <div className="mt-sm flex flex-wrap items-center gap-xs" aria-label="Explore by task">
                <span className="font-body text-body-sm text-on-surface-subtle mr-xs">Explore by task</span>
                {TASK_SHORTCUTS.map((task) => {
                  const active = selectedTask === task.id;
                  return (
                    <button
                      key={task.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleTask(task)}
                      className={
                        active
                          ? "min-h-11 px-md rounded-full bg-brand-blue-dim border border-brand-blue-border text-on-brand-blue-dim font-label text-label-sm"
                          : "min-h-11 px-md rounded-full bg-surface-container border border-border-hairline text-on-surface-muted font-label text-label-sm hover:text-on-surface hover:border-border-strong"
                      }
                    >
                      {task.label}
                    </button>
                  );
                })}
              </div>
            )}

            <AskAI
              tools={allTools}
              available={ready}
              open={mode === "ai"}
              panelId="ask-panel"
              status={ask.status}
              error={ask.error}
              picks={ask.picks}
              submittedQuery={ask.submittedQuery}
              pendingQuery={ask.pendingQuery}
              query={query}
              onRetry={ask.retry}
              onCancel={ask.cancel}
              onClear={ask.clear}
              onUseSearch={handleUseSearch}
            />
          </section>

          {/* Category access */}
          {ready && mode === "search" && (
            <CategoryNav
              categories={categories}
              activeCategory={activeCategory}
              onSelectCategory={selectCategory}
              totalTools={totalTools}
              disabled={!ready}
            />
          )}

          {/* Results controls */}
          {ready && mode === "search" && (
            <div className="py-sm flex flex-row items-center justify-between gap-sm border-b border-border-hairline">
              <div className="flex flex-wrap items-baseline gap-md min-w-0">
                <h2 id="directory-title" className="font-headline text-headline-md text-on-surface truncate" tabIndex={-1}>
                  {directoryTitle}
                </h2>
                <span
                  id="results-count"
                  className="font-body text-body-sm text-on-surface-subtle tabular-nums"
                  aria-live="polite"
                >
                  {resultsLabel}
                </span>
              </div>

              <div className="flex items-center gap-sm flex-wrap">
                {showModeToggle && (
                  <button
                    type="button"
                    className="inline-flex items-center justify-center px-md py-xs rounded-md bg-surface-container border border-border-hairline text-on-surface font-label text-label-sm transition-colors duration-120 hover:bg-surface-container-high hover:border-border-strong"
                    onClick={() => setListMode(!showAll)}
                  >
                    {showAll ? "Show fewer" : `Show all ${filteredTools.length}`}
                  </button>
                )}
                <SortSelect value={sortId} onChange={setSortId} disabled={!ready} />
              </div>
            </div>
          )}

          {/* Directory */}
          <div id="directory" className="py-md" hidden={mode === "ai" || undefined}>
            {!ready ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
                {Array.from({ length: 3 }, (_, i) => (
                  <div key={i} className="p-xl bg-surface-elevated rounded-md animate-pulse h-40" />
                ))}
              </div>
            ) : filteredTools.length === 0 ? (
              <EmptyState query={query} onReset={reset} onAskAI={() => enterAskMode(query)} />
            ) : (
              <>
                <section aria-label="Directory results">
                  <ul className="grid grid-cols-1 md:grid-cols-2 md:gap-x-xl border-b border-border-hairline">
                    {visibleTools.map((tool) => (
                      <ToolCard key={`${tool.index}-${tool.id}`} tool={tool} variant="entry" />
                    ))}
                  </ul>
                </section>

                {!showAll && <DirectoryPagination page={page} totalPages={totalPages} onPage={goToPage} />}
              </>
            )}
          </div>

          {/* Secondary discovery */}
          {ready && mode === "search" && (
            <div className="pb-xl">
              <RecentlyAdded tools={allTools} onViewAllNewest={handleViewAllNewest} variant="compact" />
            </div>
          )}
        </main>

        <Footer />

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
