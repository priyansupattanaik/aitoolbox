import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Loader2, X } from "lucide-react";
import { fetchRecommendations } from "../../services/recommendService.js";
import { MAX_QUERY_CHARS, normalizeQuery } from "../../utils/recommendLimits.js";
import { safeHttpUrl } from "../../utils/url.js";
import { cardSummary } from "../../utils/summary.js";
import { resolveIcon } from "../../utils/icons.js";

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
    event?.preventDefault?.();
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

  const fillPrompt = (prompt) => {
    setText(prompt);
  };

  if (!open) return null;

  const resultTitle = results.length === 1 ? "Suggested tool" : "Suggested tools";

  return (
    <section id={panelId} aria-label="Ask AI" className="mt-md flex flex-col gap-md">
      <form className="flex flex-col sm:flex-row gap-sm" onSubmit={submit} aria-busy={loading}>
        <input
          id={inputId}
          type="text"
          aria-label="Describe what you want to accomplish"
          placeholder="e.g. I need a tool that can run language models locally on my computer."
          value={text}
          disabled={!available}
          onChange={(e) => {
            const next = e.target.value;
            if ([...next].length > MAX_QUERY_CHARS) return;
            setText(next);
          }}
          className="flex-1 bg-surface-elevated border border-brand-blue-border rounded-md px-lg py-md text-on-surface placeholder:text-on-surface-subtle font-body text-body-md focus:border-brand-blue focus:ring-0 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!available || loading || tooShort || tooLong}
          className="inline-flex items-center justify-center gap-sm px-xl py-md rounded-md bg-brand-blue text-on-brand-blue font-label text-label-md transition-colors duration-120 hover:bg-on-brand-blue-dim focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue shrink-0 disabled:opacity-50"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
          <span>{loading ? "Finding tools..." : "Find tools"}</span>
        </button>
      </form>
      <div className="flex flex-wrap items-center gap-sm">
        <span className="font-mono text-mono-sm text-on-surface-subtle">Try:</span>
        <button
          type="button"
          onClick={() => fillPrompt("I need a tool that can run language models locally on my computer.")}
          className="px-md py-xs rounded-sm bg-surface-container border border-border-hairline text-on-surface-muted font-label text-label-sm hover:text-on-surface hover:border-border-strong transition-colors duration-120"
        >
          Run LLMs locally
        </button>
        <button
          type="button"
          onClick={() => fillPrompt("Build a multi-agent workflow with Python and tool calling.")}
          className="px-md py-xs rounded-sm bg-surface-container border border-border-hairline text-on-surface-muted font-label text-label-sm hover:text-on-surface hover:border-border-strong transition-colors duration-120"
        >
          Python multi-agent workflow
        </button>
      </div>
      <p id={hintId} className="font-mono text-mono-sm text-on-surface-subtle">
        Recommendations are selected from this directory. {length}/{MAX_QUERY_CHARS}
      </p>
      <p id={statusId} className="sr-only" role="status" aria-live="polite">{liveText}</p>

      {(loading || status === "error" || (status === "done" && results.length === 0)) && (
        <div className="text-body-sm text-on-surface-muted">
          {loading && "Finding tools..."}
          {status === "error" && <span className="text-error">{error}</span>}
          {status === "done" && results.length === 0 && "No tool in this directory matches that yet. Try describing it differently."}
        </div>
      )}

      {status === "done" && results.length > 0 && (
        <div className="pt-md border-t border-border-hairline">
          <div className="font-mono text-mono-sm text-on-brand-blue-dim mb-sm">{results.length} catalog recommendations via NVIDIA NIM</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-md">
            {results.map(({ tool, reason }) => (
              <ToolCard key={`ai-${tool.index}-${tool.id}`} tool={tool} reason={reason} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}