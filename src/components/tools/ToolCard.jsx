import { ArrowUpRight } from "lucide-react";
import { SheetIcon } from "../common/SheetIcon.jsx";
import { cardSummary } from "../../utils/summary.js";
import { formatMetaDate } from "../../utils/formatters.js";

/**
 * The one tool card used everywhere: the index, Editor's Pick and Ask AI results.
 * Cards in a grid share the row height; the summary clamps to two lines and the
 * metadata row always sits at the bottom so every card lines up.
 *
 * @param {{
 *   tool: object,
 *   eyebrow?: string,
 *   reason?: string,
 *   pick?: boolean
 * }} props
 */
export function ToolCard({ tool, eyebrow = "", reason = "", pick = false }) {
  const href = tool.href || tool.url || "";
  const summary = reason || cardSummary(tool);
  const date = tool.added ? formatMetaDate(tool.added) : "";
  const hasGitHub = typeof tool.github === "string" && /^https?:\/\//i.test(tool.github.trim());

  const content = (
    <>
      {eyebrow && <span className="card-eyebrow">{eyebrow}</span>}
      <span className="card-head">
        <SheetIcon name={tool.icon} size={16} className="card-icon" />
        <span className="card-title">
          <span className="card-name" title={tool.name}>
            {pick && <span className="pickmark" aria-hidden="true">✳</span>}
            {tool.name}
          </span>
          {tool.host && <span className="card-host">{tool.host}</span>}
        </span>
        {href && <ArrowUpRight className="card-arrow" size={16} strokeWidth={1.75} aria-hidden="true" />}
      </span>
      <span className="card-sum">{summary}</span>
      <span className="card-meta">
        {tool.categoryName && <span className="card-cat">{tool.categoryName}</span>}
        {hasGitHub && <span>GitHub</span>}
        {date && <time dateTime={tool.added}>{date}</time>}
      </span>
    </>
  );

  const className = `card${pick ? " card--pick" : ""}`;
  if (!href) return <div className={`${className} is-static`}>{content}</div>;
  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer">
      {content}
    </a>
  );
}
