import React, { useMemo } from "react";
import { Star } from "lucide-react";
import { ToolCard } from "./ToolCard.jsx";
import { groupEditorsPick } from "../../utils/summary.js";

/** "Editor's Pick": hand-picked tools grouped by what they are used for. */
export function EditorsPick({ tools }) {
  const groups = useMemo(() => groupEditorsPick(tools), [tools]);
  if (!groups.length) return null;
  return (
    <section className="editors-section" aria-labelledby="editors-title">
      <h2 id="editors-title" className="editors-title">
        <Star size={15} aria-hidden="true" />
        Editor&apos;s Pick
      </h2>
      {groups.map((group) => (
        <div className="editors-group" key={group.label}>
          <h3 className="editors-group-title">{group.label}</h3>
          <div className="tools-grid editors-grid">
            {group.tools.map((tool) => (
              <ToolCard key={`editors-${tool.index}-${tool.id}`} tool={tool} domId={`editors-tool-${tool.index}`} />
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
