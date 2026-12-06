import React from "react";
import { AlertTriangle } from "lucide-react";

/**
 * Shown when the directory cannot be loaded.
 *
 * @param {{ message?: string|null, onRetry: () => void }} props
 */
export function CatalogError({ message, onRetry }) {
  const safeDetail = message && !/sheet|google|spreadsheet/i.test(message) ? message : "";
  return (
    <main className="loading-view">
      <div className="loading-card status-card" role="alert">
        <AlertTriangle size={20} className="alert-icon" aria-hidden="true" strokeWidth={1.75} />
        <div className="loading-text">
          <h1 className="loading-title">Unable to load the directory</h1>
          <p className="loading-sub">
            The directory could not be loaded. Check your connection and try again.
            {safeDetail ? ` ${safeDetail}` : ""}
          </p>
        </div>
        <button type="button" className="retry-btn" onClick={onRetry}>Retry</button>
      </div>
    </main>
  );
}
