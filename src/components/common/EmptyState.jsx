import React from "react";
import { Search } from "lucide-react";

/**
 * @param {{
 *   query: string,
 *   onReset: () => void
 * }} props
 */
export function EmptyState({ query, onReset }) {
  return (
    <div className="empty-state-card" role="status">
      <Search size={18} aria-hidden="true" strokeWidth={1.75} />
      <h3>No matching tools</h3>
      <p>
        {query.trim()
          ? `Nothing matches “${query.trim()}”. Try a different search or reset your filters.`
          : "Try a different search or reset your filters."}
      </p>
      <button type="button" className="reset-action-btn" onClick={onReset}>
        Reset search and filters
      </button>
    </div>
  );
}
