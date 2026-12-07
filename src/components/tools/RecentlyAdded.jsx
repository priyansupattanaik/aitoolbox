import { useMemo } from "react";
import { recentlyAdded } from "../../utils/summary.js";
import { formatSheetDate } from "../../utils/formatters.js";

/** The newest entries as a wrapping row of links (never truncated mid-word). */
export function RecentlyAdded({ tools }) {
  const recent = useMemo(() => recentlyAdded(tools, 5), [tools]);
  if (!recent.length) return null;
  const day = formatSheetDate(recent[0].added);

  return (
    <section className="recent" aria-label="Recently added">
      <span className="recent-label">
        <span className="dot" aria-hidden="true" />New{day ? ` · ${day}` : ""}
      </span>
      <ul className="recent-list">
        {recent.map((tool) => (
          <li key={`recent-${tool.index}-${tool.id}`}>
            {tool.href ? (
              <a className="recent-item" href={tool.href} target="_blank" rel="noopener noreferrer">{tool.name}</a>
            ) : (
              <span className="recent-item">{tool.name}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
