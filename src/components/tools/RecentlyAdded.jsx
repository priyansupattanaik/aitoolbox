import { recentlyAdded, latestAddedDate } from "../../utils/summary.js";
import { formatSheetDate } from "../../utils/formatters.js";
import { safeHttpUrl } from "../../utils/url.js";
import { GitBranch } from "lucide-react";

function formatDate(iso) {
  if (!iso) return "";
  // Show "Dec 06" style from ISO date
  const d = new Date(iso + "T00:00:00");
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "2-digit" });
}

export function RecentlyAdded({ tools, onViewAllNewest, variant = "ledger" }) {
  const items = recentlyAdded(tools, 4);
  if (!items.length) return null;

  if (variant === "strip") {
    const latest = items[0];
    const href = safeHttpUrl(latest.url);
    return (
      <section aria-label="Recently added" className="bg-surface-elevated border border-border-hairline rounded-md px-md py-sm">
        <div className="flex items-center justify-between mb-xs">
          <span className="font-mono text-mono-sm text-on-surface-subtle uppercase">Recently Added</span>
          <span className="font-mono text-mono-sm text-on-brand-blue-dim tabular-nums">{formatDate(latest.added)}</span>
        </div>
        <div className="flex items-center justify-between gap-sm py-xs">
          {href ? (
            <a href={href} target="_blank" rel="noopener noreferrer" className="font-title text-title-sm text-on-surface truncate">
              {latest.name}
            </a>
          ) : (
            <span className="font-title text-title-sm text-on-surface truncate">{latest.name}</span>
          )}
          <span className="font-mono text-mono-sm text-on-surface-subtle shrink-0">{latest.categoryName || latest.category}</span>
        </div>
        {onViewAllNewest && (
          <button
            type="button"
            onClick={onViewAllNewest}
            className="mt-xs font-label text-label-sm text-on-brand-blue-dim hover:text-brand-blue"
          >
            View all newest
          </button>
        )}
      </section>
    );
  }

  return (
    <aside aria-label="Recently added resources" className="bg-surface-elevated border border-border-hairline rounded-md">
      <div className="flex items-center justify-between px-lg py-md border-b border-border-hairline">
        <div className="flex items-center gap-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-blue" aria-hidden="true" />
          <h2 className="font-mono text-mono-sm text-on-surface uppercase">Recently Added</h2>
        </div>
        <button
          type="button"
          onClick={onViewAllNewest}
          className="font-label text-label-sm text-on-brand-blue-dim hover:text-brand-blue transition-colors duration-120"
        >
          View all newest
        </button>
      </div>
      <ul className="divide-y divide-border-hairline">
        {items.map((tool) => {
          const href = safeHttpUrl(tool.url);
          return (
            <li key={`${tool.index}-${tool.id}`} className="group flex items-center justify-between gap-md px-lg py-md hover:bg-surface-container transition-colors duration-120">
              <div className="min-w-0">
                {href ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-title text-title-sm text-on-surface group-hover:text-brand-blue truncate block"
                  >
                    {tool.name}
                  </a>
                ) : (
                  <span className="font-title text-title-sm text-on-surface truncate block">{tool.name}</span>
                )}
                <span className="font-mono text-mono-sm text-on-surface-subtle truncate block">
                  {tool.categoryName || tool.category}
                </span>
              </div>
              <span className="font-mono text-mono-sm text-on-surface-subtle tabular-nums shrink-0">
                {formatDate(tool.added)}
              </span>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}