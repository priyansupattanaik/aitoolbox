import { useEffect, useId, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { ToolCard } from "./ToolCard.jsx";
import { groupEditorsPick, readEditorsPickOpen, writeEditorsPickOpen } from "../../utils/summary.js";

function storage() {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

/**
 * Editor's Pick: hand-picked tools. Subgroups flow together in one responsive
 * grid (each card carries its subgroup label), so small subgroups never leave
 * half-empty rows. Collapsible; the visitor's choice is remembered, and picking
 * Editor's Pick in the category filter always shows it open.
 *
 * @param {{ tools: object[], forceOpen?: boolean }} props
 */
export function EditorsPick({ tools, forceOpen = false }) {
  const groups = useMemo(() => groupEditorsPick(tools), [tools]);
  const flat = useMemo(() => groups.flatMap((g) => g.tools.map((tool) => ({ tool, label: g.label }))), [groups]);
  const panelId = useId();
  const [saved, setSaved] = useState(() => readEditorsPickOpen(storage()));
  const open = forceOpen || saved;

  useEffect(() => {
    if (!forceOpen) setSaved(readEditorsPickOpen(storage()));
  }, [forceOpen]);

  if (!flat.length) return null;

  const toggle = () => {
    const next = !open;
    setSaved(next);
    writeEditorsPickOpen(storage(), next);
  };

  const heading = (
    <>
      <span className="picks-heading">
        <span className="pickmark" aria-hidden="true">✳</span>
        <span id="picks-title" className="picks-title">Editor’s Pick</span>
        <span className="count">{flat.length}</span>
      </span>
      <span className="picks-sub">{groups.length} groups · hand-picked</span>
    </>
  );

  return (
    <section className={`picks${open ? " is-open" : ""}`} aria-labelledby="picks-title">
      {forceOpen ? (
        <div className="picks-toggle is-static">
          {heading}
        </div>
      ) : (
        <button
          type="button"
          className="picks-toggle"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={toggle}
        >
          {heading}
          <span className="picks-action">
            {open ? "Hide" : "Show"}
            <ChevronDown className={`chev${open ? " is-open" : ""}`} size={16} strokeWidth={1.75} aria-hidden="true" />
          </span>
        </button>
      )}
      <div id={panelId} className={`picks-panel${open ? " is-open" : ""}`} inert={!open}>
        <div className="picks-inner">
        <div className="grid picks-grid">
          {flat.map(({ tool, label }) => (
            <ToolCard key={`pick-${tool.index}-${tool.id}`} tool={tool} eyebrow={label} pick />
          ))}
        </div>
        </div>
      </div>
    </section>
  );
}
