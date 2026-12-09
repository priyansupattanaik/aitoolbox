import { SearchX } from "lucide-react";

export function EmptyState({ query, onReset, onAskAI }) {
  const q = String(query || "").trim();
  return (
    <div className="py-2xl px-lg text-center border-b border-border-hairline flex flex-col items-center" role="status">
      <SearchX className="w-8 h-8 text-on-surface-subtle mb-md" aria-hidden="true" />
      <h3 className="font-headline text-headline-md text-on-surface">
        {q ? `No tools match “${q}”` : "No tools match these filters"}
      </h3>
      <p className="font-body text-body-md text-on-surface-muted mt-xs max-w-[52ch] text-pretty">
        {q
          ? "Try a shorter or broader word. Search covers tool names, descriptions, categories and websites across the whole directory."
          : "Clear the category filter, or describe the task to Ask AI."}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-sm mt-lg">
        <button
          type="button"
          onClick={onReset}
          className="px-lg py-sm rounded-md bg-surface-container border border-border-hairline text-on-surface font-label text-label-md hover:bg-surface-container-high"
        >
          Clear search and filters
        </button>
        {onAskAI && (
          <button
            type="button"
            onClick={onAskAI}
            className="px-lg py-sm rounded-md bg-brand-blue text-on-brand-blue font-label text-label-md hover:bg-on-brand-blue-dim"
          >
            Ask AI about this
          </button>
        )}
      </div>
    </div>
  );
}
