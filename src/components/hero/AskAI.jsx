import { Loader2, Sparkles, X } from "lucide-react";
import { useMemo } from "react";
import { AskAIResults } from "./AskAIResults.jsx";
import { cardSummary } from "../../utils/summary.js";
import { safeHttpUrl } from "../../utils/url.js";
import { matchTool, prepareSearch } from "../../utils/search.js";

/**
 * Ask AI panel: results and recovery only. The one discovery input lives in
 * SearchBar, so the page never shows a second text field.
 *
 * It stays mounted while directory search is shown, so finished results survive
 * a mode switch.
 */
export function AskAI({
  tools = [],
  open = false,
  panelId = "ask-panel",
  status = "idle",
  error = "",
  picks = [],
  outcome = "",
  refine = null,
  errorOutcome = "",
  submittedQuery = "",
  pendingQuery = "",
  query = "",
  available = true,
  onRetry,
  onCancel,
  onClear,
  onUseSearch,
  onRefine,
}) {
  const toolById = useMemo(() => new Map(tools.map((tool) => [tool.id, tool])), [tools]);
  const results = useMemo(
    () => picks.map((pick) => ({ tool: toolById.get(pick.id), reason: pick.reason })).filter((row) => row.tool),
    [picks, toolById]
  );

  // Honest fallback: ordinary directory matches, computed in the browser and
  // labelled as such. They are never presented as AI recommendations.
  const fallback = useMemo(() => {
    if (status !== "error" || !submittedQuery) return [];
    const prepared = prepareSearch(submittedQuery);
    if (!prepared.tokens.length) return [];
    return tools
      .map((tool) => ({ tool, verdict: matchTool(tool, prepared) }))
      .filter((row) => row.verdict.match && safeHttpUrl(row.tool.url || row.tool.href))
      .sort((a, b) => b.verdict.score - a.verdict.score)
      .slice(0, 3);
  }, [status, submittedQuery, tools]);

  const loading = status === "loading";
  const edited = Boolean(submittedQuery) && query.trim() !== submittedQuery;
  const retryAfterLimit = /too many requests/i.test(error);

  return (
    <section id={panelId} aria-label="Ask AI" hidden={!open} className="mt-lg flex flex-col gap-md max-w-[900px]">
      <p className="sr-only" role="status" aria-live="polite">
        {loading ? "Finding tools…" : ""}
      </p>

      {loading && (
        <div className="rounded-lg border border-border-hairline bg-surface-elevated px-lg py-md flex flex-col gap-sm">
          <p className="font-body text-body-md text-on-surface inline-flex items-center gap-sm">
            <Loader2 className="w-4 h-4 animate-spin text-brand-blue" aria-hidden="true" />
            Finding tools for “{pendingQuery || submittedQuery}”…
          </p>
          <p className="font-body text-body-sm text-on-surface-subtle">This can take a few seconds. Cancel is in the search field.</p>
        </div>
      )}

      {status === "error" && (
        <div className="rounded-lg border border-border-hairline bg-surface-elevated px-lg py-md flex flex-col gap-sm" role="alert">
          <p className="font-headline text-title-md text-on-surface">The AI assistant could not answer</p>
          <p className="font-body text-body-md text-on-surface-muted">{error}</p>
          <p className="font-body text-body-sm text-on-surface-subtle">
            {retryAfterLimit
              ? "The assistant allows a few requests per minute. Wait a moment, then try again."
              : errorOutcome === "invalid-output"
                ? "The answer could not be checked against the catalog. Try again, or search the directory by keyword."
                : "Your words are still in the box above. Try again, or search the directory by keyword."}
          </p>
          <div className="flex flex-wrap items-center gap-sm">
            <button
              type="button"
              onClick={onRetry}
              className="px-md py-sm rounded-md bg-brand-blue text-on-brand-blue font-label text-label-md hover:bg-on-brand-blue-dim"
            >
              Try again
            </button>
            {onUseSearch && (
              <button
                type="button"
                onClick={() => onUseSearch(submittedQuery || query)}
                className="px-md py-sm rounded-md bg-surface-container border border-border-hairline text-on-surface font-label text-label-md hover:bg-surface-container-high"
              >
                Search the directory
              </button>
            )}
          </div>

          {fallback.length > 0 && (
            <div className="mt-sm pt-md border-t border-border-hairline">
              <p className="font-body text-body-sm text-on-surface-subtle">
                Directory search finds these entries. This is not an AI suggestion.
              </p>
              <ul className="mt-sm flex flex-col gap-sm">
                {fallback.map(({ tool }) => {
                  const href = safeHttpUrl(tool.url || tool.href);
                  return (
                    <li key={`fallback-${tool.index}-${tool.id}`} className="flex flex-col">
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-title text-[15px] font-semibold text-on-surface hover:text-brand-blue"
                      >
                        {tool.name}
                      </a>
                      <span className="font-body text-body-sm text-on-surface-muted">{cardSummary(tool)}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      {status === "done" && outcome === "refine" && refine && (
        <div className="rounded-lg border border-border-hairline bg-surface-elevated px-lg py-md flex flex-col gap-sm" role="status">
          <p className="font-headline text-title-md text-on-surface">{refine.question}</p>
          <p className="font-body text-body-md text-on-surface-muted max-w-[70ch]">
            This request could match several parts of the directory. Choose one, or edit the text above, then press Find tools.
          </p>
          {Array.isArray(refine.kept) && refine.kept.length > 0 && (
            <p className="font-body text-body-sm text-on-surface-subtle">
              Your requirements stay in the request: {refine.kept.join(", ")}.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-sm">
            {(refine.options || []).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => onRefine?.(option)}
                className="min-h-11 px-md rounded-full bg-surface-container border border-border-hairline text-on-surface font-label text-label-sm hover:border-border-strong"
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {status === "done" && results.length === 0 && outcome !== "refine" && (
        <div className="rounded-lg border border-border-hairline bg-surface-elevated px-lg py-md flex flex-col gap-sm" role="status">
          <p className="font-headline text-title-md text-on-surface">
            {outcome === "unsupported-requirement"
              ? "Those requirements are not stated in this directory"
              : outcome === "rejected-selections"
                ? "Those suggestions did not match the catalog"
                : "Nothing in this directory fits yet"}
          </p>
          <p className="font-body text-body-md text-on-surface-muted max-w-[70ch]">
            {outcome === "unsupported-requirement"
              ? "No catalog entry clearly meets every requirement you named. Remove one requirement, or search the directory by keyword."
              : outcome === "rejected-selections"
                ? "The assistant named entries that the catalog does not support for this request, so none are shown. Try again, or search the directory."
                : "We did not find a catalog entry that clearly matches this request. Try fewer words, a broader task, or browse the categories."}
          </p>
          <div className="flex flex-wrap items-center gap-sm">
            {outcome === "rejected-selections" && onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="px-md py-sm rounded-md bg-brand-blue text-on-brand-blue font-label text-label-md hover:bg-on-brand-blue-dim"
              >
                Try again
              </button>
            )}
            <button
              type="button"
              onClick={onClear}
              className="px-md py-sm rounded-md bg-surface-container border border-border-hairline text-on-surface font-label text-label-md hover:bg-surface-container-high"
            >
              Start over
            </button>
            {onUseSearch && (
              <button
                type="button"
                onClick={() => onUseSearch(submittedQuery)}
                className="px-md py-sm rounded-md bg-surface-container border border-border-hairline text-on-surface font-label text-label-md hover:bg-surface-container-high"
              >
                Search these words instead
              </button>
            )}
          </div>
        </div>
      )}

      {status === "done" && results.length > 0 && (
        <div>
          <AskAIResults results={results} query={submittedQuery} />
          {edited && (
            <p className="mt-md font-body text-body-sm text-on-surface-subtle" role="status">
              These suggestions are for “{submittedQuery}”. The text in the box has changed, so press Find tools to refresh
              them.
            </p>
          )}
          <div className="mt-md flex flex-wrap items-center gap-sm">
            <button
              type="button"
              onClick={onClear}
              className="px-md py-sm rounded-md bg-surface-container border border-border-hairline text-on-surface font-label text-label-md hover:bg-surface-container-high"
            >
              Clear suggestions
            </button>
            {onUseSearch && (
              <button
                type="button"
                onClick={() => onUseSearch(submittedQuery)}
                className="px-md py-sm rounded-md bg-surface-container border border-border-hairline text-on-surface font-label text-label-md hover:bg-surface-container-high"
              >
                Search the directory for these words
              </button>
            )}
          </div>
        </div>
      )}

      {status === "idle" && available && (
        <p className="font-body text-body-sm text-on-surface-subtle">
          <Sparkles className="inline w-3.5 h-3.5 -mt-0.5 text-brand-blue" aria-hidden="true" /> Describe a task in your own
          words, then press Find tools.
        </p>
      )}
    </section>
  );
}
