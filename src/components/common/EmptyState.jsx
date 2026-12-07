/**
 * @param {{
 *   query: string,
 *   onReset: () => void
 * }} props
 */
export function EmptyState({ query, onReset }) {
  return (
    <div className="state" role="status">
      <h2>No matching tools</h2>
      <p>
        {query.trim()
          ? `Nothing matches “${query.trim()}”. Try a different search or reset your filters.`
          : "Try a different search or reset your filters."}
      </p>
      <button type="button" className="statebtn" onClick={onReset}>
        Reset search and filters
      </button>
    </div>
  );
}
