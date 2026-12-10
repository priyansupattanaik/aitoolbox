import { safeHttpUrl } from "../../utils/url.js";
import { cardSummary } from "../../utils/summary.js";
import { resolveIcon } from "../../utils/icons.js";
import { ArrowUpRight, GitBranch } from "lucide-react";

function formatDateShort(iso) {
  if (!iso) return "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const d = new Date(iso + "T00:00:00");
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "2-digit" });
}

/**
 * One directory entry. Name, one plain description and a single "View tool"
 * target. Secondary facts (category, GitHub, date) stay quiet underneath.
 */
export function ToolCard({ tool, className = "" }) {
  const href = safeHttpUrl(tool?.url || tool?.href);
  const Icon = resolveIcon(tool?.icon);
  const summary = cardSummary(tool || {});
  const hasGitHub = typeof tool?.github === "string" && /^https?:\/\//i.test(tool.github.trim());
  const name = tool?.name || "";
  const host = tool?.host || "";
  const category = tool?.categoryName || tool?.category || "";

  return (
    <li className={`group py-lg border-t border-border-hairline flex flex-col gap-sm ${className}`.trim()}>
      <div className="flex items-start gap-md min-w-0">
        <div className="w-9 h-9 rounded-sm bg-surface-container border border-border-hairline flex items-center justify-center shrink-0 text-on-surface">
          <Icon className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-xs min-w-0">
            {href ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-title text-[16px] font-semibold text-on-surface group-hover:text-brand-blue transition-colors duration-120 truncate"
              >
                {name}
              </a>
            ) : (
              <span className="font-title text-[16px] font-semibold text-on-surface truncate">{name}</span>
            )}
          </div>
        </div>
        {href && (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-xs shrink-0 min-h-11 px-sm font-label text-label-sm text-on-brand-blue-dim hover:text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue rounded-sm"
          >
            View tool
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        )}
      </div>

      <p className="font-body text-body-md text-on-surface-muted text-pretty max-w-[70ch]">{summary}</p>

      {(category || tool?.added || tool?.source || host || hasGitHub) && (
        <details className="font-body text-body-sm text-on-surface-subtle">
          <summary className="cursor-pointer min-h-11 inline-flex items-center text-on-surface-subtle hover:text-on-surface">
            More about this entry
          </summary>
          <div className="flex flex-wrap items-center gap-x-md gap-y-xs pt-xs">
            {category && <span>{category}</span>}
            {host && <span>{host}</span>}
            {tool?.added ? <span className="tabular-nums">Added {formatDateShort(tool.added)}</span> : null}
            {tool?.source ? <span>{tool.source}</span> : null}
            {hasGitHub && (
              <a href={tool.github.trim()} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-xs min-h-6 text-on-surface-muted hover:text-brand-blue">
                <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
                Repository
              </a>
            )}
          </div>
        </details>
      )}
    </li>
  );
}
