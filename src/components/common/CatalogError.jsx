import { CloudOff } from "lucide-react";

/**
 * Shown when the directory cannot be loaded.
 *
 * @param {{ message?: string|null, onRetry: () => void }} props
 */
export function CatalogError({ message, onRetry }) {
  const safeDetail = message && !/sheet|google|spreadsheet/i.test(message) ? message : "";
  return (
    <main className="error-view">
      <div className="state state--panel" role="alert">
        <CloudOff className="state-icon" size={22} strokeWidth={1.5} aria-hidden="true" />
        <h1>Unable to load the directory</h1>
        <p>
          The directory could not be loaded. Check your connection and try again.
          {safeDetail ? ` ${safeDetail}` : ""}
        </p>
        <button type="button" className="btn btn--primary" onClick={onRetry}>Retry</button>
      </div>
    </main>
  );
}
