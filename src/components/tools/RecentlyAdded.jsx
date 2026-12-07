import React, { useMemo } from "react";
import { recentlyAdded } from "../../utils/summary.js";
import { formatDayMonth } from "../../utils/formatters.js";

/** The newest entries as one quiet, internally scrollable strip. */
export function RecentlyAdded({ tools }) {
  const recent = useMemo(() => recentlyAdded(tools, 4), [tools]);
  if (!recent.length) return null;
  const day = formatDayMonth(recent[0].added);

  return (
    <p className="recent">
      <span className="lbl">new</span>
      {day && <span>{day} —</span>}
      {recent.map((tool, i) => (
        <React.Fragment key={`recent-${tool.index}-${tool.id}`}>
          {i > 0 && <span aria-hidden="true">·</span>}
          {tool.href ? (
            <a href={tool.href} target="_blank" rel="noopener noreferrer">{tool.name}</a>
          ) : (
            <span>{tool.name}</span>
          )}
        </React.Fragment>
      ))}
    </p>
  );
}
