import React from "react";
import { ArrowUpRight } from "lucide-react";
import { SheetIcon } from "../common/SheetIcon.jsx";
import { formatSheetDate } from "../../utils/formatters.js";
import { cardSummary } from "../../utils/summary.js";

/**
 * One directory entry. The visible description is clamped to two lines.
 * The full summary string stays in the DOM.
 *
 * @param {{
 *   tool: {
 *     id: string,
 *     name: string,
 *     shortDescription?: string,
 *     description?: string,
 *     href?: string|null,
 *     host?: string,
 *     categoryName?: string,
 *     icon?: string,
 *     added?: string,
 *     github?: string,
 *     index?: number
 *   },
 *   domId?: string,
 *   reason?: string
 * }} props
 */
function ToolCardComponent({ tool, domId, reason }) {
  const summary = cardSummary(tool);
  const elementId = domId || `tool-${tool.id}`;
  const dateLabel = tool.added ? formatSheetDate(tool.added) : "";
  const githubLabel = typeof tool.github === "string" && /^https?:\/\//i.test(tool.github.trim());

  const content = (
    <div className="tool-card-inner">
      <div className="tool-card-head">
        <div className="tool-avatar-shell">
          <SheetIcon name={tool.icon} size={18} />
        </div>
        <div className="tool-meta-block">
          <h3 className="tool-name">{tool.name}</h3>
          {tool.host && <span className="tool-host-label">{tool.host}</span>}
        </div>
        {tool.href && (
          <ArrowUpRight className="tool-external" size={16} aria-hidden="true" strokeWidth={1.75} />
        )}
      </div>

      {summary && <p className="tool-card-description">{summary}</p>}

      {reason && (
        <p className="tool-card-reason">
          <span className="reason-label">Why it fits</span>
          {reason}
        </p>
      )}

      {(tool.categoryName || githubLabel || dateLabel) && (
        <div className="tool-card-foot">
          {(tool.categoryName || githubLabel) && (
            <div className="tool-card-meta">
              {tool.categoryName && <span className="tool-card-category">{tool.categoryName}</span>}
              {githubLabel && <span className="tool-card-github">GitHub</span>}
            </div>
          )}
          {dateLabel && <time className="tool-date" dateTime={tool.added}>{dateLabel}</time>}
        </div>
      )}

      {tool.href && <span className="sr-only">Opens external website for {tool.name} in a new tab</span>}
    </div>
  );

  if (tool.href) {
    return (
      <a id={elementId} href={tool.href} target="_blank" rel="noopener noreferrer" className="tool-card">
        {content}
      </a>
    );
  }
  return (
    <div id={elementId} className="tool-card is-static">
      {content}
    </div>
  );
}

export const ToolCard = React.memo(ToolCardComponent);
