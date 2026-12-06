import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, Loader2, X } from "lucide-react";
import { ToolCard } from "../tools/ToolCard.jsx";
import { fetchRecommendations } from "../../services/recommendService.js";
import { MAX_QUERY_CHARS, normalizeQuery } from "../../utils/recommendLimits.js";

/**
 * Catalog assistance behind a disclosure. Collapsing keeps the request, input, and results.
 *
 * @param {{ tools: Array<{ id: string, index: number }>, onActiveChange?: (active: boolean) => void, available?: boolean }} props
 */
export function AskAI({ tools, onActiveChange, available = true }) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [picks, setPicks] = useState([]);
  const [open, setOpen] = useState(false);
  const controllerRef = useRef(null);
  const requestSeq = useRef(0);
  const inputId = useId();
  const hintId = useId();
  const statusId = useId();
  const panelId = useId();

  useEffect(() => () => controllerRef.current?.abort(), []);
  useEffect(() => {
    onActiveChange?.(status !== "idle");
  }, [status, onActiveChange]);

  const toolById = useMemo(() => new Map(tools.map((tool) => [tool.id, tool])), [tools]);
  const results = useMemo(
    () => picks.map((pick) => ({ tool: toolById.get(pick.id), reason: pick.reason })).filter((row) => row.tool),
    [picks, toolById]
  );

  const prepared = normalizeQuery(text);
  const length = prepared.length;
  const tooShort = length < 3;
  const tooLong = length > MAX_QUERY_CHARS;
  const loading = status === "loading";

  const liveText = loading
    ? "Finding tools..."
    : status === "error"
      ? error
      : status === "done" && results.length === 0
        ? "No tool in this directory matches that yet. Try describing it differently."
        : status === "done" && results.length > 0
          ? `Suggested ${results.length} ${results.length === 1 ? "tool" : "tools"}.`
          : "";

  const cue = !open && loading
    ? "Finding tools..."
    : !open && status === "error"
      ? "Unavailable"
      : !open && status === "done" && results.length > 0
        ? `${results.length} ${results.length === 1 ? "suggestion" : "suggestions"}`
        : !open && status === "done"
          ? "No match"
          : "";

  const submit = async (event) => {
    event.preventDefault();
    if (loading || !prepared.ok) return;
    const seq = requestSeq.current + 1;
    requestSeq.current = seq;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setStatus("loading");
    setError("");
    try {
      const { picks: next } = await fetchRecommendations(text, controller.signal);
      if (requestSeq.current !== seq) return;
      setPicks(next);
      setStatus("done");
    } catch (err) {
      if (requestSeq.current !== seq) return;
      if (err?.name === "AbortError") return;
      setPicks([]);
      setError(err?.message || "Something went wrong. Please try again.");
      setStatus("error");
    }
  };

  const clear = () => {
    requestSeq.current += 1;
    controllerRef.current?.abort();
    setText("");
    setPicks([]);
    setError("");
    setStatus("idle");
  };

  const resultTitle = results.length === 1 ? "Suggested tool" : "Suggested tools";

  return (
    <section className="ask-ai">
      <p id={statusId} className="sr-only" role="status" aria-live="polite">{liveText}</p>
      <button
        type="button"
        className="disclosure-row"
        aria-expanded={open}
        aria-controls={panelId}
        disabled={!available}
        onClick={() => setOpen((value) => !value)}
      >
        <span>Need help choosing?</span>
        <span className="disclosure-end">
          {cue && <span className="disclosure-cue">{cue}</span>}
          <span>Ask AI</span>
          <ChevronDown className={`disclosure-chevron${open ? " is-open" : ""}`} size={16} aria-hidden="true" strokeWidth={1.75} />
        </span>
      </button>

      <div id={panelId} className="ask-panel" hidden={!open}>
        <form className="ask-ai-form" onSubmit={submit} aria-busy={loading}>
          <label htmlFor={inputId} className="ask-ai-label">Describe what you need</label>
          <div className="ask-ai-row">
            <textarea
              id={inputId}
              className="ask-ai-input"
              rows={1}
              value={text}
              placeholder="Edit a video, or summarize a PDF"
              disabled={!available}
              aria-describedby={`${hintId} ${statusId}`}
              onChange={(e) => {
                const next = e.target.value;
                if ([...next].length > 800) return;
                setText(next);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !e.isComposing) submit(e);
              }}
            />
            <div className="ask-ai-actions">
              <button type="submit" className="ask-ai-btn" disabled={!available || loading || tooShort || tooLong}>
                {loading && <Loader2 size={16} className="ask-ai-spin" aria-hidden="true" strokeWidth={1.75} />}
                {loading ? "Finding tools..." : "Ask AI"}
              </button>
              {(status !== "idle" || text) && (
                <button type="button" className="ask-ai-clear" onClick={clear} aria-label="Clear AI request and results">
                  <X size={16} aria-hidden="true" strokeWidth={1.75} />
                </button>
              )}
            </div>
          </div>
          <p id={hintId} className="ask-ai-hint">
            <span>Recommendations are selected from this directory.</span>
            <span className="ask-ai-count">{length}/{MAX_QUERY_CHARS}</span>
          </p>
        </form>

        {(loading || status === "error" || (status === "done" && results.length === 0)) && (
          <div className="ask-ai-status" aria-hidden="true">
            {loading && "Finding tools..."}
            {status === "error" && <span className="ask-ai-error">{error}</span>}
            {status === "done" && results.length === 0 && "No tool in this directory matches that yet. Try describing it differently."}
          </div>
        )}

        {status === "done" && results.length > 0 && (
          <div className="ask-ai-results">
            <h3 className="ask-ai-results-title">
              {resultTitle}
              <span className="ask-ai-results-count">{results.length}</span>
            </h3>
            <div className="tools-grid ask-results-grid">
              {results.map(({ tool, reason }) => (
                <ToolCard key={`ai-${tool.index}-${tool.id}`} tool={tool} domId={`ai-tool-${tool.index}`} reason={reason} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
