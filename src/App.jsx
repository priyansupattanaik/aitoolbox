import React from "react";
import { useCatalog } from "./hooks/useCatalog.js";
import { useCatalogDirectory } from "./hooks/useCatalogDirectory.js";
import { Header } from "./components/layout/Header.jsx";
import { Footer } from "./components/layout/Footer.jsx";
import { SearchBar } from "./components/hero/SearchBar.jsx";
import { AskAI } from "./components/hero/AskAI.jsx";
import { CategoryNav } from "./components/filters/CategoryNav.jsx";
import { SortSelect } from "./components/filters/SortSelect.jsx";
import { ToolRow } from "./components/tools/ToolRow.jsx";
import { DirectoryPagination } from "./components/tools/DirectoryPagination.jsx";
import { EditorsPick } from "./components/tools/EditorsPick.jsx";
import { RecentlyAdded } from "./components/tools/RecentlyAdded.jsx";
import { EmptyState } from "./components/common/EmptyState.jsx";
import { CatalogError } from "./components/common/CatalogError.jsx";
import { ErrorBoundary } from "./components/common/ErrorBoundary.jsx";
import { CascadeItem } from "./components/common/CascadeItem.jsx";
import { Cascade, FadeRise, MaskedLines, Thread } from "./components/nocturne-motion.tsx";
import { EDITORS_PICK_ID } from "./utils/summary.js";

export default function App() {
  const { catalog, loading, error, reloadCatalog } = useCatalog();
  const {
    query, setQuery, activeCategory, selectCategory, sortId, setSortId,
    categories, allTools, filteredTools, visibleTools,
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
  const realCategoryCount = categories.filter((category) => category.id !== EDITORS_PICK_ID).length;
  const pickCount = ready ? allTools.reduce((n, tool) => n + (tool.editorsPick ? 1 : 0), 0) : null;
  const trimmedQuery = query.trim();
  const showEditorsPick = ready && !askActive && !trimmedQuery && (activeCategory === "all" || activeCategory === EDITORS_PICK_ID);
  const editorsOnly = showEditorsPick && activeCategory === EDITORS_PICK_ID;
  const showModeToggle = ready && filteredTools.length > pageSize;
  const first = filteredTools.length === 0 ? 0 : startIndex + 1;
  const last = endIndex;
  const indexNumber = showEditorsPick ? "02" : "01";

  return (
    <ErrorBoundary>
      <div className="shell">
        <a className="skip-link" href="#tools-directory">Skip to tools</a>
        <Header
          totalTools={totalTools}
          totalCategories={ready ? realCategoryCount : null}
          onBrandClick={reset}
        />

        <main className="wrap" id="tools-directory">
          <section className="hero">
            <FadeRise slot={0}>
              <p className="kicker smallcaps">a curated index — no sponsors, no rankings</p>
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
                A quiet, carefully kept index of AI tools, agent frameworks and developer resources —{" "}
                <b>every entry links to its own site</b>. Search a name, choose from the contents, or describe a job and ask the AI.
              </p>
            </FadeRise>

            <FadeRise slot={2}>
              <SearchBar query={query} setQuery={setQuery} disabled={!ready} totalTools={totalTools} />
            </FadeRise>

            <FadeRise slot={3} className="quiet">
              <p className="ask">
                Can’t name it?{" "}
                <button
                  type="button"
                  aria-expanded={askOpen}
                  aria-controls="ask-panel"
                  onClick={() => setAskOpen((value) => !value)}
                >
                  Describe the job → Ask AI
                </button>
              </p>
              <RecentlyAdded tools={allTools} />
            </FadeRise>

            <AskAI
              tools={allTools}
              available={ready}
              onActiveChange={setAskActive}
              open={askOpen}
              panelId="ask-panel"
            />

            <CategoryNav
              mode="chips"
              categories={categories}
              activeCategory={activeCategory}
              onSelectCategory={selectCategory}
              totalTools={totalTools}
              disabled={!ready}
            />
          </section>

          <Thread />

          <div className="layout">
            <CategoryNav
              mode="rail"
              categories={categories}
              activeCategory={activeCategory}
              onSelectCategory={selectCategory}
              totalTools={totalTools}
              disabled={!ready}
            />

            <section aria-label="Directory">
              {showEditorsPick && <EditorsPick tools={allTools} />}

              {!editorsOnly && (
                <>
                  <div className="sechead" style={{ marginTop: showEditorsPick ? 44 : 0 }}>
                    <span className="num">{indexNumber}</span>
                    <h2 id="directory-title" tabIndex={-1}>The Index</h2>
                    <span className="n" data-testid="results-count" aria-live="polite">
                      {`${first}–${last} / ${filteredTools.length}`}
                    </span>
                    <div className="headtools">
                      {showModeToggle && (
                        <button type="button" className="showall" onClick={() => setListMode(!showAll)}>
                          {showAll ? "Use paginated view" : `Show all ${filteredTools.length} tools`}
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
                      <p className="loading">Loading tools...</p>
                    ) : filteredTools.length === 0 ? (
                      <EmptyState query={query} onReset={reset} />
                    ) : (
                      <>
                        <Cascade className="index">
                          <ul className="indexlist">
                            {visibleTools.map((tool, i) => (
                              <li key={`${tool.index}-${tool.id}`}>
                                <CascadeItem>
                                  <ToolRow tool={tool} number={startIndex + i + 1} />
                                </CascadeItem>
                              </li>
                            ))}
                          </ul>
                        </Cascade>
                        {!showAll && (
                          <DirectoryPagination page={page} totalPages={totalPages} onPage={goToPage} />
                        )}
                      </>
                    )}
                  </div>
                </>
              )}
            </section>
          </div>
        </main>

        <Footer
          totalTools={totalTools}
          totalCategories={ready ? realCategoryCount : null}
          pickCount={pickCount}
        />
      </div>
    </ErrorBoundary>
  );
}
