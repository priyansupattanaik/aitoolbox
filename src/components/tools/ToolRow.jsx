import { cardSummary } from "../../utils/summary.js";
import { formatMetaDate } from "../../utils/formatters.js";

/** Shared inline arrow: a thin 12px diagonal, currentColor. */
export const ArrowSvg = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="M2 10L10 2M4 2h6v6" />
  </svg>
);

/**
 * One directory entry. "pick" rows lead with the blue asterisk, numbered rows
 * carry the mono index. Both are real links to the tool's own site.
 *
 * @param {{
 *   tool: object,
 *   number?: number|null,
 *   pick?: boolean,
 *   reason?: string
 * }} props
 */
export function ToolRow({ tool, number = null, pick = false, reason = "" }) {
  const href = tool.href || tool.url || "";
  const summary = reason || cardSummary(tool);
  const date = tool.added ? formatMetaDate(tool.added) : "";
  const hasGitHub = typeof tool.github === "string" && /^https?:\/\//i.test(tool.github.trim());

  const content = (
    <>
      {number != null && <span className="no">{String(number).padStart(3, "0")}</span>}
      <span className="name">
        <span>
          {pick && <span className="pickmark" aria-hidden="true">✳</span>}
          {tool.name}
        </span>
        {tool.host && <span className="host">{tool.host}</span>}
      </span>
      <span className="sum">{summary}</span>
      <span className="meta">
        {tool.categoryName && <span>{tool.categoryName}</span>}
        {hasGitHub && <span>GitHub</span>}
        {date && <span>{date}</span>}
        <span className="arrow" aria-hidden="true"><ArrowSvg /></span>
      </span>
    </>
  );

  const className = `row${number != null ? " row--no" : ""}`;

  if (!href) {
    return <span className={`${className} is-static`}>{content}</span>;
  }

  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer">
      {content}
    </a>
  );
}
