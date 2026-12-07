import React, { useMemo } from "react";
import { ToolRow } from "./ToolRow.jsx";
import { Cascade } from "../nocturne-motion.tsx";
import { CascadeItem } from "../common/CascadeItem.jsx";
import { groupEditorsPick } from "../../utils/summary.js";

/** "The Selection": hand-picked tools, grouped by what they are used for. */
export function EditorsPick({ tools }) {
  const groups = useMemo(() => groupEditorsPick(tools), [tools]);
  const count = useMemo(() => groups.reduce((n, group) => n + group.tools.length, 0), [groups]);

  if (!groups.length) return null;

  return (
    <>
      <div className="sechead">
        <span className="num">01</span>
        <h2>The Selection</h2>
        <span className="n">{`${String(count).padStart(2, "0")} tools · ${groups.length} groups`}</span>
      </div>
      <Cascade className="picks">
        {groups.map((group) => (
          <React.Fragment key={group.label}>
            <CascadeItem>
              <p className="group">{group.label}</p>
            </CascadeItem>
            {group.tools.map((tool) => (
              <CascadeItem key={`editors-${tool.index}-${tool.id}`}>
                <ToolRow tool={tool} pick />
              </CascadeItem>
            ))}
          </React.Fragment>
        ))}
      </Cascade>
    </>
  );
}
