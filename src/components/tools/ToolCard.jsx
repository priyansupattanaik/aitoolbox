import { safeHttpUrl } from "../../utils/url.js";
import { cardSummary } from "../../utils/summary.js";
import { resolveIcon } from "../../utils/icons.js";
import { GitBranch, ArrowUpRight } from "lucide-react";

function formatDateShort(iso) {
  if (!iso) return "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const d = new Date(iso + "T00:00:00");
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "2-digit" });
}

export function ToolCard({ tool, variant = "card", eyebrow = "", reason = "", pick = false, className = "" }) {
  const href = safeHttpUrl(tool?.url || tool?.href);
  const Icon = resolveIcon(tool?.icon);
  const summary = reason || cardSummary(tool || {});
  const hasGitHub = typeof tool?.github === "string" && /^https?:\/\//i.test((tool.github || "").trim());
  const name = tool?.name || "";
  const host = tool?.host || "";
  const category = tool?.categoryName || tool?.category || "";

  if (variant === "spotlight") {
    return (
      <article className={`group p-xl bg-surface-elevated hover:bg-surface-container transition-colors duration-120 flex flex-col justify-between gap-lg ${className}`.trim()}>
        <div>
          <div className="flex items-start justify-between gap-md">
            <div className="w-10 h-10 rounded-md bg-surface-container border border-border-hairline flex items-center justify-center text-on-surface group-hover:border-brand-blue-border transition-colors duration-120">
              <Icon className="w-5 h-5" aria-hidden="true" />
            </div>
            {href && (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${name}`}
                className="inline-flex items-center justify-center w-8 h-8 rounded-sm text-on-surface-muted hover:text-brand-blue hover:bg-surface-container-high transition-colors duration-120"
              >
                <ArrowUpRight className="w-4 h-4" />
              </a>
            )}
          </div>
          <div className="mt-lg">
            <div className="flex items-center gap-xs">
              {href ? (
                <a href={href} target="_blank" rel="noopener noreferrer" className="font-headline text-title-md text-on-surface group-hover:text-brand-blue transition-colors duration-120">
                  {name}
                </a>
              ) : (
                <span className="font-headline text-title-md text-on-surface">{name}</span>
              )}
              {hasGitHub && <GitBranch className="w-3.5 h-3.5 text-on-surface-subtle shrink-0" aria-label="GitHub repository" />}
            </div>
            <div className="font-mono text-mono-sm text-on-surface-subtle truncate mt-xs">{host}</div>
            <p className="font-body text-body-sm text-on-surface-muted mt-md text-pretty">{summary}</p>
          </div>
        </div>
        <div className="flex items-center justify-between pt-md border-t border-border-hairline">
          <span className="font-label text-label-sm text-on-surface-muted">{category}</span>
          <span className="font-mono text-mono-sm text-on-surface-subtle tabular-nums">{formatDateShort(tool?.added)}</span>
        </div>
      </article>
    );
  }

  if (variant === "entry") {
    return (
      <li className={`group py-lg flex flex-col gap-sm md:gap-md border-t border-border-hairline md:border-l-0 ${className}`.trim()}>
        <div className="flex items-start justify-between gap-md">
          <div className="flex items-center gap-md min-w-0">
            <div className="w-9 h-9 rounded-sm bg-surface-container border border-border-hairline flex items-center justify-center shrink-0 text-on-surface">
              <Icon className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-xs">
                {href ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className="font-title text-title-sm text-on-surface group-hover:text-brand-blue transition-colors duration-120 truncate">
                    {name}
                  </a>
                ) : (
                  <span className="font-title text-title-sm text-on-surface truncate">{name}</span>
                )}
                {hasGitHub && <GitBranch className="w-3.5 h-3.5 text-on-surface-subtle shrink-0" aria-label="GitHub repository" />}
              </div>
              <div className="font-mono text-mono-sm text-on-surface-subtle truncate">{host}</div>
            </div>
          </div>
          {href && (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${name}`}
              className="inline-flex items-center justify-center w-9 h-9 rounded-sm bg-surface-container text-on-surface-muted shrink-0 hover:text-brand-blue"
            >
              <ArrowUpRight className="w-4 h-4" />
            </a>
          )}
        </div>
        <p className="font-body text-body-sm text-on-surface-muted text-pretty">{summary}</p>
        <div className="flex items-center justify-between gap-md">
          <span className="font-label text-label-sm text-on-surface-muted px-sm py-xs rounded-sm bg-surface-container border border-border-hairline">
            {category}
          </span>
          <span className="font-mono text-mono-sm text-on-surface-subtle tabular-nums">{formatDateShort(tool?.added)}</span>
        </div>
      </li>
    );
  }

  // default card (AI results etc.)
  return (
    <a
      href={href || "#"}
      target="_blank"
      rel="noopener noreferrer"
      className={`p-md rounded-md bg-surface-container border border-border-hairline hover:border-brand-blue transition-colors duration-120 block ${className}`.trim()}
    >
      {eyebrow && <div className="font-mono text-mono-sm text-on-brand-blue-dim mb-xs">{eyebrow}</div>}
      <div className="flex items-center gap-xs">
        <Icon className="w-4 h-4 text-on-surface" aria-hidden="true" />
        <div className="font-title text-title-sm text-on-surface">{name}</div>
      </div>
      {summary && <p className="font-body text-body-sm text-on-surface-muted mt-xs">{summary}</p>}
    </a>
  );
}