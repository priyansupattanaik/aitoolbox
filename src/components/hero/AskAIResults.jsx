import { ArrowUpRight, GitBranch } from "lucide-react";
import { safeHttpUrl } from "../../utils/url.js";
import { cardSummary } from "../../utils/summary.js";
import { resolveIcon } from "../../utils/icons.js";

/**
 * One AI recommendation. Rendered as a readable full-width row, never as a
 * narrow card grid. Imported by AskAI (and rendered on its own in the test
 * suite), so a missing component import cannot hide behind a passing build.
 */
export function AskAIResults({ results, query = "" }) {
  if (!Array.isArray(results) || results.length === 0) return null;
  const headingId = "ask-ai-results-title";
  return (
    <section aria-labelledby={headingId} className="pt-lg border-t border-border-hairline">
      <h2 id={headingId} className="font-headline text-headline-md text-on-surface">
        {results.length === 1 ? "One tool from this directory" : `${results.length} tools from this directory`}
      </h2>
      <p className="font-body text-body-sm text-on-surface-subtle mt-xs max-w-[70ch]">
        {query ? `For “${query}” — ` : ""}suggested by AI and matched to the catalog. Check the tool's own site for current
        details.
      </p>
      <ul className="mt-md divide-y divide-border-hairline border-t border-border-hairline">
        {results.map(({ tool, reason }) => {
          const href = safeHttpUrl(tool.url || tool.href);
          const Icon = resolveIcon(tool.icon);
          const description = cardSummary(tool);
          return (
            <li key={`ai-${tool.index}-${tool.id}`} className="py-lg flex flex-col gap-sm">
              <div className="flex items-start gap-md">
                <div className="w-9 h-9 rounded-sm bg-surface-container border border-border-hairline flex items-center justify-center shrink-0 text-on-surface">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-xs">
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-title text-[16px] font-semibold text-on-surface hover:text-brand-blue transition-colors duration-120"
                      >
                        {tool.name}
                      </a>
                    ) : (
                      <span className="font-title text-[16px] font-semibold text-on-surface">{tool.name}</span>
                    )}
                    {tool.github ? <GitBranch className="w-3.5 h-3.5 text-on-surface-subtle" aria-label="GitHub repository" /> : null}
                  </div>
                  <div className="font-mono text-mono-sm text-on-surface-subtle truncate">
                    {tool.categoryName || tool.category}
                    {tool.host ? ` · ${tool.host}` : ""}
                  </div>
                </div>
                {href && (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${tool.name}`}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-sm bg-surface-container text-on-surface-muted shrink-0 hover:text-brand-blue"
                  >
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                )}
              </div>
              {reason && (
                <p className="font-body text-body-md text-on-surface text-pretty max-w-[80ch]">{reason}</p>
              )}
              {description && description !== reason && (
                <p className="font-body text-body-sm text-on-surface-muted text-pretty max-w-[80ch]">{description}</p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
