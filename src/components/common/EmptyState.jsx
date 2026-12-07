import { SearchX } from "lucide-react";

export function EmptyState({ query, onReset, onAskAI }) {
  const q = query.trim();
  return (
    <div className="py-4xl text-center border-b border-border-hairline" role="status">
      <SearchX className="w-8 h-8 text-on-surface-subtle mx-auto mb-md" aria-hidden="true" />
      <h3 className="font-headline text-headline-md text-on-surface">No matching tools in directory</h3>
      <p className="font-body text-body-md text-on-surface-muted mt-xs max-w-md mx-auto">
        {q
          ? `No tools match “${q}”. Try a broader keyword, clear your category filter, or switch to Ask AI.`
          : "Try a broader keyword, clear your category filter, or switch to Ask AI to describe what you are trying to build."}
      </p>
      <div className="flex items-center justify-center gap-md mt-xl">
        <button
          type="button"
          onClick={onReset}
          className="px-lg py-sm rounded-md bg-surface-container border border-border-hairline text-on-surface font-label text-label-md hover:bg-surface-container-high"
        >
          Reset filters
        </button>
        {onAskAI && (
          <button
            type="button"
            onClick={onAskAI}
            className="px-lg py-sm rounded-md bg-brand-blue text-on-brand-blue font-label text-label-md hover:bg-on-brand-blue-dim"
          >
            Ask AI instead
          </button>
        )}
      </div>
    </div>
  );
}