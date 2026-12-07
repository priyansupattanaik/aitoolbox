import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Loader2, X } from "lucide-react";
import { ToolCard } from "../tools/ToolCard.jsx";
import { fetchRecommendations } from "../../services/recommendService.js";
import { MAX_QUERY_CHARS, normalizeQuery } from "../../utils/recommendLimits.js";

/**
 * Catalog assistance behind the hero's "Ask AI" button. Collapsing keeps the
 * request, input and results; the trigger lives in the hero.
 *
 * @param {{
 *   tools: Array<{ id: string, index: number }>,
 *   onActiveChange?: (active: boolean) => void,
 *   available?: boolean,
 *   open?: boolean,
 *   panelId?: string
 * }} props
 */
export function AskAI({ tools, onActiveChange, available = true, open = false, panelId = "ask-panel" }) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [picks, setPicks] = useState([]);
  const controllerRef = useRef(null);
  const requestSeq = useRef(0);
  const inputId = useId();
  const hintId = useId();
  const statusId = useId();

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

  if (!open) return null;

  const resultTitle = results.length === 1 ? "Suggested tool" : "Suggested tools";

  return (
    <section className="askpanel" id={panelId} aria-label="Ask AI">
      <p id={statusId} className="sr-only" role="status" aria-live="polite">{liveText}</p>
      <form className="askform" onSubmit={submit} aria-busy={loading}>
        <label htmlFor={inputId} className="asklabel">Describe what you need</label>
        <div className="askrow">
          <textarea
            id={inputId}
            className="askinput"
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
          <div className="askactions">
            <button type="submit" className="btn btn--primary askbtn" disabled={!available || loading || tooShort || tooLong}>
              {loading && <Loader2 size={13} className="spin" aria-hidden="true" strokeWidth={1.75} />}
              {loading ? "Finding tools..." : "Ask AI"}
            </button>
            {(status !== "idle" || text) && (
              <button type="button" className="icon-btn askclear" onClick={clear} aria-label="Clear AI request and results">
                <X size={14} aria-hidden="true" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </div>
        <p id={hintId} className="askhint">
          <span>Recommendations are selected from this directory.</span>
          <span>{length}/{MAX_QUERY_CHARS}</span>
        </p>
      </form>

      {(loading || status === "error" || (status === "done" && results.length === 0)) && (
        <div className="askstatus" aria-hidden="true">
          {loading && "Finding tools..."}
          {status === "error" && <span className="askerror">{error}</span>}
          {status === "done" && results.length === 0 && "No tool in this directory matches that yet. Try describing it differently."}
        </div>
      )}

      {status === "done" && results.length > 0 && (
        <div className="askresults">
          <h3>
            {resultTitle}
            <span className="n">{results.length}</span>
          </h3>
          <div className="grid askslist">
            {results.map(({ tool, reason }) => (
              <ToolCard key={`ai-${tool.index}-${tool.id}`} tool={tool} reason={reason} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
