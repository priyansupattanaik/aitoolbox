import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";

function isTextEntry(node) {
  if (!node || node.nodeType !== 1) return false;
  const tag = node.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return Boolean(node.isContentEditable);
}

export function SearchBar({ query, setQuery, disabled = false, totalTools = null, placeholder }) {
  const inputRef = useRef(null);
  const [narrow, setNarrow] = useState(false);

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
        setQuery("");
        inputRef.current?.blur();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setQuery]);

  const resolvedPlaceholder =
    placeholder ||
    (narrow
      ? totalTools
        ? "Search tools, repos, or categories..."
        : "Search tools, repos, or categories..."
      : totalTools
        ? `Search by tool name, keyword, GitHub repo, or category...`
        : "Search by tool name, keyword, GitHub repo, or category...");

  return (
    <form
      role="search"
      onSubmit={(e) => e.preventDefault()}
      className="relative flex items-center w-full bg-surface-elevated border border-border-strong rounded-md transition-colors duration-120 focus-within:border-brand-blue"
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
        aria-label="Search AI ToolBox"
        disabled={disabled}
        onChange={(e) => setQuery(e.target.value)}
        className="flex-1 min-w-0 bg-transparent border-0 text-on-surface placeholder:text-on-surface-subtle font-body text-body-md px-md py-md focus:ring-0 focus:outline-none"
      />
      {!narrow && !query && (
        <span className="hidden sm:inline-flex items-center px-sm py-xs mr-md rounded-sm bg-surface-container border border-border-hairline font-mono text-mono-sm text-on-surface-subtle">
          /
        </span>
      )}
      {query && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            setQuery("");
            inputRef.current?.focus();
          }}
          className="inline-flex items-center justify-center px-md py-sm mr-xs rounded-sm text-on-surface-muted hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </form>
  );
}