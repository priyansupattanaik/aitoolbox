import { recentlyAdded } from "../../utils/summary.js";
import { safeHttpUrl } from "../../utils/url.js";

function formatDate(iso) {
  if (!iso) return "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const d = new Date(iso + "T00:00:00");
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "2-digit" });
}

/**
 * Compact secondary discovery. It shows three real dated entries and one
 * action that clears filters and sorts by newest, so the result is predictable.
 * The full "ledger" and "strip" variants were removed with the old masthead.
 */
export function RecentlyAdded({ tools, onViewAllNewest }) {
  const items = recentlyAdded(tools, 3);
  if (!items.length) return null;

  return (
    <section aria-labelledby="recently-added-title" className="border-t border-border-hairline pt-lg">
      <div className="flex items-center justify-between gap-md">
        <h2 id="recently-added-title" className="font-headline text-title-md text-on-surface">
          Recently added
        </h2>
        {onViewAllNewest && (
          <button
            type="button"
            onClick={onViewAllNewest}
            className="inline-flex items-center min-h-11 px-sm -mx-sm font-label text-label-sm text-on-brand-blue-dim hover:text-brand-blue transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue rounded-sm"
          >
            View all newest
          </button>
        )}
      </div>
      <ul className="mt-sm grid grid-cols-1 sm:grid-cols-3 gap-sm">
        {items.map((tool) => {
          const href = safeHttpUrl(tool.url);
          return (
            <li key={`${tool.index}-${tool.id}`} className="min-w-0 rounded-md border border-border-hairline bg-surface-elevated px-md py-sm">
              <div className="flex items-baseline justify-between gap-sm">
                {href ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center min-h-6 font-title text-title-sm text-on-surface truncate hover:text-brand-blue transition-colors duration-120"
                  >
                    {tool.name}
                  </a>
                ) : (
                  <span className="font-title text-title-sm text-on-surface truncate">{tool.name}</span>
                )}
                <span className="font-mono text-mono-sm text-on-surface-subtle tabular-nums shrink-0">
                  {formatDate(tool.added)}
                </span>
              </div>
              <span className="font-body text-body-sm text-on-surface-subtle truncate block">
                {tool.categoryName || tool.category}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
