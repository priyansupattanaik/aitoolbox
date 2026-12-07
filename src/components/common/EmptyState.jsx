import { SearchX } from "lucide-react";

/**
 * @param {{ query: string, onReset: () => void }} props
 */
export function EmptyState({ query, onReset }) {
  const q = query.trim();
  return (
    <div className="state" role="status">
      <SearchX className="state-icon" size={22} strokeWidth={1.5} aria-hidden="true" />
      <h3>No matching tools</h3>
      <p>
        {q ? `Nothing matches “${q}”. Try a different word, or ask the AI to suggest one.` : "Try a different search or reset your filters."}
      </p>
      <button type="button" className="btn" onClick={onReset}>Reset search and filters</button>
    </div>
  );
}
