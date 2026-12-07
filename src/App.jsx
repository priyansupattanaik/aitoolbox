import React from "react";
import { Sparkles } from "lucide-react";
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
import { FadeRise, MaskedLines } from "./components/nocturne-motion.tsx";
import { EDITORS_PICK_ID, latestAddedDate } from "./utils/summary.js";
import { rangeLabel } from "./utils/pagination.js";

export default function App() {
  const { catalog, loading, refreshing, error, syncedAt, reloadCatalog, refreshCatalog } = useCatalog();
  const {
    query, setQuery, activeCategory, selectCategory, sortId, setSortId,
    categories, activeCategoryMeta, allTools, filteredTools, visibleTools,
    page, totalPages, startIndex, endIndex, showAll, goToPage, resetDiscovery, setListMode, pageSize,
  } = useCatalogDirectory(catalog);
  const [askActive, setAskActive] = React.useState(false);
  const [askOpen, setAskOpen] = React.useState(false);

  const reset = () => {
    resetDiscovery();
    setAskOpen(false);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  if (!loading && !catalog) return <CatalogError message={error} onRetry={reloadCatalog} />;

  const ready = Boolean(catalog);
  const totalTools = ready ? allTools.length : null;
  const realCategoryCount = ready ? categories.filter((category) => category.id !== EDITORS_PICK_ID).length : null;
  const pickCount = ready ? allTools.reduce((n, tool) => n + (tool.editorsPick ? 1 : 0), 0) : null;
  const latestAdded = ready ? latestAddedDate(allTools) : "";
  const trimmedQuery = query.trim();
  const showEditorsPick = ready && !askActive && !trimmedQuery && (activeCategory === "all" || activeCategory === EDITORS_PICK_ID);
  const editorsOnly = showEditorsPick && activeCategory === EDITORS_PICK_ID;
  const showModeToggle = ready && filteredTools.length > pageSize;
  const directoryTitle = trimmedQuery ? "Search results" : activeCategoryMeta?.name || "All tools";
  const resultsLabel = ready
    ? rangeLabel({ total: filteredTools.length, startIndex, endIndex, query: trimmedQuery, showAll, pageSize })
    : "Loading…";

  return (
    <ErrorBoundary>
      <div className="shell">
        <a className="skip-link" href="#directory">Skip to tools</a>
        <Header
          totalTools={totalTools}
          totalCategories={realCategoryCount}
          latestAdded={latestAdded}
          onBrandClick={reset}
          onRefresh={ready ? refreshCatalog : undefined}
          refreshing={refreshing}
          syncedAt={syncedAt}
        />

        <main className="wrap" id="main">
          <section className="hero" aria-label="Introduction">
            <FadeRise slot={0}>
              <p className="kicker">A curated index · no sponsors, no rankings</p>
            </FadeRise>

            <MaskedLines
              lines={[
                "Every tool,",
                <React.Fragment key="second-line">
                  <span className="it">hand-picked</span><span className="dot">.</span>
                </React.Fragment>,
              ]}
            />

            <FadeRise slot={1}>
              <p className="lede">
                A carefully kept index of AI tools, agent frameworks and developer resources.{" "}
                <b>Every entry links to its own site.</b> Search by name, browse by category, or describe a job and ask the AI.
              </p>
            </FadeRise>

            <FadeRise slot={2}>
              <SearchBar query={query} setQuery={setQuery} disabled={!ready} totalTools={totalTools} />
              <div className="hero-actions">
                <button
                  type="button"
                  className={`btn${askOpen ? " is-active" : ""}`}
                  aria-expanded={askOpen}
                  aria-controls="ask-panel"
                  onClick={() => setAskOpen((value) => !value)}
                  disabled={!ready}
                >
                  <Sparkles size={15} strokeWidth={1.75} aria-hidden="true" />
                  {askOpen ? "Close Ask AI" : "Describe a job · Ask AI"}
                </button>
                {ready && <RecentlyAdded tools={allTools} />}
              </div>
            </FadeRise>

            <AskAI
              tools={allTools}
              available={ready}
              onActiveChange={setAskActive}
              open={askOpen}
              panelId="ask-panel"
            />
          </section>

          <CategoryNav
            mode="chips"
            categories={categories}
            activeCategory={activeCategory}
            onSelectCategory={selectCategory}
            totalTools={totalTools}
            disabled={!ready}
          />

          <div className="layout" id="directory">
            <CategoryNav
              mode="rail"
              categories={categories}
              activeCategory={activeCategory}
              onSelectCategory={selectCategory}
              totalTools={totalTools}
              disabled={!ready}
            />

            <div className="content">
              {showEditorsPick && <EditorsPick tools={allTools} forceOpen={editorsOnly} />}

              {!editorsOnly && (
                <section className="index" aria-labelledby="directory-title">
                  <div className="sechead">
                    <div className="sechead-title">
                      <h2 id="directory-title" tabIndex={-1}>{directoryTitle}</h2>
                      <span className="count" data-testid="results-count" aria-live="polite">{resultsLabel}</span>
                    </div>
                    <div className="sechead-tools">
                      {showModeToggle && (
                        <button type="button" className="btn btn--ghost" onClick={() => setListMode(!showAll)}>
                          {showAll ? "Paginate" : `Show all ${filteredTools.length}`}
                        </button>
                      )}
                      <SortSelect value={sortId} onChange={setSortId} disabled={!ready} />
                    </div>
                  </div>

                  <div
                    className="directory-body"
                    aria-busy={loading ? "true" : undefined}
                    data-filtered-count={ready ? filteredTools.length : ""}
                    data-mounted-count={ready ? visibleTools.length : 0}
                    data-expected-cards={ready ? (showAll ? filteredTools.length : Math.min(pageSize, filteredTools.length)) : 0}
                  >
                    {!ready ? (
                      <div className="grid" aria-hidden="true">
                        {Array.from({ length: 6 }, (_, i) => <div className="card card--skeleton" key={i} />)}
                      </div>
                    ) : filteredTools.length === 0 ? (
                      <EmptyState query={query} onReset={reset} />
                    ) : (
                      <>
                        <div className="grid">
                          {visibleTools.map((tool) => (
                            <ToolCard key={`${tool.index}-${tool.id}`} tool={tool} />
                          ))}
                        </div>
                        {!showAll && (
                          <DirectoryPagination page={page} totalPages={totalPages} onPage={goToPage} />
                        )}
                      </>
                    )}
                  </div>
                </section>
              )}
            </div>
          </div>
        </main>

        <Footer totalTools={totalTools} totalCategories={realCategoryCount} pickCount={pickCount} />
      </div>
    </ErrorBoundary>
  );
}
