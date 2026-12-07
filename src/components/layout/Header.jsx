import { RotateCw } from "lucide-react";
import { formatSheetDate } from "../../utils/formatters.js";

function timeLabel(date) {
  if (!date) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/**
 * @param {{
 *   totalTools: number|null,
 *   totalCategories: number|null,
 *   latestAdded?: string,
 *   onBrandClick?: () => void,
 *   onRefresh?: () => void,
 *   refreshing?: boolean,
 *   syncedAt?: Date|null
 * }} props
 */
export function Header({ totalTools, totalCategories, latestAdded = "", onBrandClick, onRefresh, refreshing = false, syncedAt = null }) {
  const updated = formatSheetDate(latestAdded);
  const synced = timeLabel(syncedAt);
  return (
    <header className="site-header">
      <div className="wrap bar">
        <a
          href="/"
          className="brand"
          onClick={(e) => {
            e.preventDefault();
            onBrandClick?.();
          }}
        >
          <img src="/aitoolsbox-logo.svg" alt="" width={24} height={24} />
          <span className="wordmark">ai toolbox<i>.</i></span>
        </a>
        <p className="bar-meta">
          <span><b>{totalTools ?? "—"}</b> tools</span>
          <span className="hide-xs">
            <span className="sep" aria-hidden="true">·</span>
            <b>{totalCategories ?? "—"}</b> categories
          </span>
          {updated && (
            <span className="hide-s">
              <span className="sep" aria-hidden="true">·</span>
              updated <time dateTime={latestAdded}>{updated}</time>
            </span>
          )}
        </p>
        {onRefresh && (
          <button
            type="button"
            className="icon-btn"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label={refreshing ? "Refreshing the directory" : "Refresh the directory"}
            title={synced ? `Synced with the sheet at ${synced}. Click to refresh.` : "Refresh the directory"}
          >
            <RotateCw size={15} strokeWidth={1.75} className={refreshing ? "spin" : ""} aria-hidden="true" />
          </button>
        )}
      </div>
    </header>
  );
}
