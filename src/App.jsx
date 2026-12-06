import React from "react";
import { useCatalog } from "./hooks/useCatalog.js";
import { useCatalogDirectory } from "./hooks/useCatalogDirectory.js";
import { Header } from "./components/layout/Header.jsx";
import { Footer } from "./components/layout/Footer.jsx";
import { SearchBar } from "./components/hero/SearchBar.jsx";
import { AskAI } from "./components/hero/AskAI.jsx";
import { CategoryNav } from "./components/filters/CategoryNav.jsx";
import { SortSelect } from "./components/filters/SortSelect.jsx";
import { ToolCard } from "./components/tools/ToolCard.jsx";
import { DirectoryPagination } from "./components/tools/DirectoryPagination.jsx";
import { EditorsPick } from "./components/tools/EditorsPick.jsx";
import { RecentlyAdded } from "./components/tools/RecentlyAdded.jsx";
import { EmptyState } from "./components/common/EmptyState.jsx";
import { CatalogError } from "./components/common/CatalogError.jsx";
import { ErrorBoundary } from "./components/common/ErrorBoundary.jsx";
import { rangeLabel } from "./utils/pagination.js";
import { EDITORS_PICK_ID } from "./utils/summary.js";

export default function App() {
  const { catalog, loading, error, reloadCatalog } = useCatalog();
  const {
    query, setQuery, activeCategory, selectCategory, sortId, setSortId,
    categories, activeCategoryMeta, allTools, filteredTools, visibleTools,
    page, totalPages, startIndex, endIndex, showAll, goToPage, resetDiscovery, setListMode, pageSize,
  } = useCatalogDirectory(catalog);
  const [askActive, setAskActive] = React.useState(false);

  const reset = () => {
    resetDiscovery();
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  if (!loading && !catalog) return <CatalogError message={error} onRetry={reloadCatalog} />;

  const ready = Boolean(catalog);
  const directoryTitle = activeCategoryMeta?.name || "All tools";
  const trimmedQuery = query.trim();
  const resultsLabel = ready
    ? rangeLabel({ total: filteredTools.length, startIndex, endIndex, query: trimmedQuery, showAll, pageSize })
    : "Loading tools...";
  const showEditorsPick = ready && !askActive && !trimmedQuery && (activeCategory === "all" || activeCategory === EDITORS_PICK_ID);
  const editorsOnly = showEditorsPick && activeCategory === EDITORS_PICK_ID;
  const realCategoryCount = categories.filter((c) => c.id !== EDITORS_PICK_ID).length;
  const showModeToggle = ready && filteredTools.length > pageSize;

  return (
    <ErrorBoundary>
      <div className="app-shell">
        <a className="skip-link" href="#tools-directory">Skip to tools</a>
        <a className="skip-link" href="#directory-title">Skip to results</a>
        <Header
          totalTools={ready ? allTools.length : null}
          totalCategories={ready ? realCategoryCount : null}
          onBrandClick={reset}
        />

        <main className="page-main" id="tools-directory">
          <div className="layout-main">
            <section className="intro">
              <h1>Find the right AI tool.</h1>
              <p>Explore AI tools, agent projects and developer resources.</p>
              <SearchBar query={query} setQuery={setQuery} disabled={!ready} />
              <CategoryNav
                mode="select"
                categories={categories}
                activeCategory={activeCategory}
                onSelectCategory={selectCategory}
                totalTools={ready ? allTools.length : null}
                disabled={!ready}
              />
            </section>

            <aside className="layout-sidebar">
              <CategoryNav
                mode="sidebar"
                categories={categories}
                activeCategory={activeCategory}
                onSelectCategory={selectCategory}
                totalTools={ready ? allTools.length : null}
                disabled={!ready}
              />
            </aside>

            <AskAI tools={allTools} onActiveChange={setAskActive} available={ready} />

            {!ready && (
              <section className="recent-section recent-reserve" aria-hidden="true">
                <div className="disclosure-row recent-toggle"><span>Recently added</span></div>
                <h2 className="recent-title">Recently added</h2>
                <div className="recent-panel"><div className="recent-list reserve-row" /></div>
              </section>
            )}
            {showEditorsPick && <EditorsPick tools={allTools} forceOpen={editorsOnly} />}
            {ready && !askActive && !trimmedQuery && activeCategory === "all" && <RecentlyAdded tools={allTools} />}

            {!editorsOnly && (
              <>
              <div className="directory-head">
                <div className="directory-heading">
                  <h2 id="directory-title" tabIndex={-1}>{directoryTitle}</h2>
                  <div className="results-meta">
                    <p className="results-count" data-testid="results-count" aria-live="polite">
                      {resultsLabel}
                    </p>
                    {showModeToggle && (
                      <button type="button" className="show-all-btn" onClick={() => setListMode(!showAll)}>
                        {showAll ? "Use paginated view" : `Show all ${filteredTools.length} tools`}
                      </button>
                    )}
                  </div>
                </div>
                <SortSelect value={sortId} onChange={setSortId} disabled={!ready} />
              </div>

              <div
                className="directory-body"
                aria-busy={loading ? "true" : undefined}
                data-filtered-count={ready ? filteredTools.length : ""}
                data-mounted-count={ready ? visibleTools.length : 0}
                data-expected-cards={ready ? (showAll ? filteredTools.length : Math.min(pageSize, filteredTools.length)) : 0}
              >
                {loading ? (
                  <p className="directory-loading">Loading tools...</p>
                ) : filteredTools.length === 0 ? (
                  <EmptyState query={query} onReset={reset} />
                ) : (
                  <>
                    <div className="tools-grid">
                      {visibleTools.map((tool) => (
                        <ToolCard
                          key={`${tool.index}-${tool.id}`}
                          tool={tool}
                          domId={`tool-${tool.index}`}
                        />
                      ))}
                    </div>
                    {!showAll && (
                      <DirectoryPagination page={page} totalPages={totalPages} onPage={goToPage} />
                    )}
                  </>
                )}
              </div>
              </>
            )}
          </div>
        </main>

        <Footer
          totalTools={ready ? allTools.length : null}
          totalCategories={ready ? realCategoryCount : null}
        />
      </div>
    </ErrorBoundary>
  );
}
