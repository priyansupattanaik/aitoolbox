import React, { useEffect, useId, useMemo, useState } from "react";
import { ChevronDown, Star } from "lucide-react";
import { ToolCard } from "./ToolCard.jsx";
import { groupEditorsPick, readEditorsPickOpen, writeEditorsPickOpen } from "../../utils/summary.js";

/** "Editor's Pick": hand-picked tools grouped by what they are used for. */
export function EditorsPick({ tools, forceOpen = false }) {
  const groups = useMemo(() => groupEditorsPick(tools), [tools]);
  const count = useMemo(() => groups.reduce((n, group) => n + group.tools.length, 0), [groups]);
  const panelId = useId();
  const [open, setOpen] = useState(() => forceOpen || readEditorsPickOpen(globalThis.localStorage));

  useEffect(() => {
    if (forceOpen) {
      setOpen(true);
      return;
    }
    setOpen(readEditorsPickOpen(globalThis.localStorage));
  }, [forceOpen]);

  if (!groups.length) return null;

  const toggle = () => {
    setOpen((prev) => {
      const next = !prev;
      writeEditorsPickOpen(globalThis.localStorage, next);
      return next;
    });
  };

  return (
    <section className={`editors-section${open ? " is-open" : ""}`} aria-labelledby="editors-title">
      <button
        type="button"
        className="editors-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggle}
      >
        <span id="editors-title" className="editors-title">
          <Star size={15} aria-hidden="true" />
          Editor&apos;s Pick ({count})
        </span>
        <span className="disclosure-end">
          <span className="editors-toggle-label">{open ? "Hide" : "Show"}</span>
          <ChevronDown className={`disclosure-chevron${open ? " is-open" : ""}`} size={16} aria-hidden="true" strokeWidth={1.75} />
        </span>
      </button>
      <div id={panelId} className={`editors-panel${open ? " is-open" : ""}`} aria-hidden={!open}>
        <div className="editors-panel-inner">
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
        </div>
      </div>
    </section>
  );
}
