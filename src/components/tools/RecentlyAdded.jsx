import React, { useId, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { recentlyAdded } from "../../utils/summary.js";
import { formatSheetDate } from "../../utils/formatters.js";

/** The five newest tools. Desktop shows the strip. Narrow screens use one disclosure. */
export function RecentlyAdded({ tools }) {
  const recent = useMemo(() => recentlyAdded(tools, 5), [tools]);
  const [open, setOpen] = useState(false);
  const panelId = useId();
  if (!recent.length) return null;

  return (
    <section className="recent-section" aria-label="Recently added">
      <button
        type="button"
        className="disclosure-row recent-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <span>Recently added</span>
        <span className="disclosure-end">
          <span className="disclosure-cue">{recent.length}</span>
          <ChevronDown className={`disclosure-chevron${open ? " is-open" : ""}`} size={16} aria-hidden="true" strokeWidth={1.75} />
        </span>
      </button>
      <div id={panelId} className={`recent-panel${open ? " is-open" : ""}`}>
      <h2 id="recent-title" className="recent-title">Recently added</h2>
      <ul className="recent-list">
        {recent.map((tool) => {
          const dateLabel = tool.added ? formatSheetDate(tool.added) : "";
          const body = (
            <>
              <span className="recent-name">{tool.name}</span>
              <span className="recent-meta">
                {tool.host && <span className="recent-host">{tool.host}</span>}
                {dateLabel && <time dateTime={tool.added}>{dateLabel}</time>}
              </span>
            </>
          );
          return (
            <li key={`recent-${tool.index}-${tool.id}`}>
              {tool.href ? (
                <a
                  id={`recent-tool-${tool.index}`}
                  className="recent-entry"
                  href={tool.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {body}
                </a>
              ) : (
                <span id={`recent-tool-${tool.index}`} className="recent-entry is-static">{body}</span>
              )}
            </li>
          );
        })}
      </ul>
      </div>
    </section>
  );
}
