import { useEffect, useRef, useState } from "react";
import { Search, Sparkles, X } from "lucide-react";
import { MIN_QUERY_CHARS } from "../../utils/recommendLimits.js";

function isTextEntry(node) {
  if (!node || node.nodeType !== 1) return false;
  const tag = node.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return Boolean(node.isContentEditable);
}

/**
 * The single discovery input for the whole page.
 *
 * Search mode: typing filters the directory immediately.
 * Ask AI mode: typing changes nothing; the button (or Enter) sends the request.
 * Both modes share one text value, so switching never loses the visitor's words.
 */
export function SearchBar({
  query,
  setQuery,
  disabled = false,
  placeholder,
  mode = "search",
  onSwitchMode,
  onSubmitAI,
  onCancel,
  loading = false,
  minChars = MIN_QUERY_CHARS,
}) {
  const inputRef = useRef(null);
  const [narrow, setNarrow] = useState(false);
  const aiMode = mode === "ai";

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 719px)");
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.defaultPrevented || event.isComposing || event.repeat) return;
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;

      if (event.key === "/") {
        const typing = isTextEntry(event.target) || isTextEntry(document.activeElement);
        if (typing || inputRef.current?.disabled) return;
        event.preventDefault();
        inputRef.current?.focus();
        return;
      }

      if (event.key === "Escape" && document.activeElement === inputRef.current) {
        if (loading) {
          onCancel?.();
          return;
        }
        setQuery("");
        inputRef.current?.blur();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setQuery, loading, onCancel]);

  const resolvedPlaceholder =
    placeholder ||
    (aiMode
      ? narrow
        ? "Describe your task…"
        : "Describe the task in your own words…"
      : narrow
        ? "Search tools or a task…"
        : "Find a tool or describe a task…");

  const tooShort = [...String(query || "").trim()].length < minChars;

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        if (aiMode && !loading && !tooShort) onSubmitAI?.();
      }}
      className="relative flex items-center w-full bg-surface-elevated border border-border-strong rounded-lg transition-colors duration-120 focus-within:border-brand-blue"
    >
      <Search className="w-4 h-4 text-on-surface-subtle ml-lg shrink-0" aria-hidden="true" />
      <input
        ref={inputRef}
        id="search-input"
        type="search"
        value={query}
        placeholder={resolvedPlaceholder}
        autoComplete="off"
        spellCheck={false}
        aria-label={aiMode ? "Describe the task for Ask AI" : "Search AI ToolBox"}
        aria-describedby="search-hint"
        aria-busy={loading || undefined}
        disabled={disabled}
        onChange={(e) => setQuery(e.target.value)}
        className="flex-1 min-w-0 bg-transparent border-0 text-on-surface placeholder:text-on-surface-subtle font-body text-[15px] px-md py-md focus:ring-0 focus:outline-none"
      />
      {query ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            setQuery("");
            inputRef.current?.focus();
          }}
          className="inline-flex items-center justify-center w-8 h-8 mr-xs rounded-sm text-on-surface-muted hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      ) : (
        !narrow && (
          <span
            aria-hidden="true"
            className="hidden sm:inline-flex items-center px-sm py-xs mr-sm rounded-sm bg-surface-container border border-border-hairline font-mono text-mono-sm text-on-surface-subtle"
          >
            /
          </span>
        )
      )}

      {aiMode ? (
        loading ? (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center justify-center min-h-11 gap-xs px-md sm:px-lg py-sm mr-xs rounded-md bg-surface-container border border-border-hairline text-on-surface font-label text-label-md hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Cancel</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onSwitchMode?.("search")}
              className="inline-flex items-center justify-center min-h-11 px-sm sm:px-md py-sm mr-xs rounded-md text-on-surface-muted font-label text-label-md hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue shrink-0"
            >
              Directory
            </button>
            <button
              type="submit"
              disabled={disabled || tooShort}
              className="inline-flex items-center justify-center min-h-11 gap-xs px-md sm:px-lg py-sm mr-xs rounded-md bg-brand-blue text-on-brand-blue font-label text-label-md whitespace-nowrap transition-colors duration-120 hover:bg-on-brand-blue-dim focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue shrink-0 disabled:opacity-50"
            >
              <span>Find tools</span>
            </button>
          </>
        )
      ) : (
        <button
          type="button"
          onClick={() => onSwitchMode?.("ai")}
          disabled={disabled}
          className="inline-flex items-center justify-center min-h-11 gap-xs px-md sm:px-lg py-sm mr-xs rounded-md bg-brand-blue-dim border border-brand-blue-border text-on-brand-blue-dim font-label text-label-md whitespace-nowrap transition-colors duration-120 hover:bg-brand-blue hover:text-on-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Ask AI</span>
        </button>
      )}
    </form>
  );
}
