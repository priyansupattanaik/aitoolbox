import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";

function isTextEntry(node) {
  if (!node || node.nodeType !== 1) return false;
  const tag = node.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return Boolean(node.isContentEditable);
}

/**
 * @param {{
 *   query: string,
 *   setQuery: (q: string) => void,
 *   disabled?: boolean,
 *   totalTools?: number|null
 * }} props
 */
export function SearchBar({ query, setQuery, disabled = false, totalTools = null }) {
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

  const placeholder = narrow
    ? (totalTools ? `Search ${totalTools} tools` : "Search tools")
    : (totalTools ? `Search ${totalTools} tools by name, host or category` : "Search by name, host or category");

  return (
    <div className="search">
      <Search className="glyph" size={18} strokeWidth={1.75} aria-hidden="true" />
      <input
        ref={inputRef}
        id="search-input"
        type="search"
        value={query}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck="false"
        aria-label="Search tools by name, description or category"
        disabled={disabled}
        onChange={(e) => setQuery(e.target.value)}
      />
      {query ? (
        <button
          type="button"
          className="clear"
          aria-label="Clear search query"
          onClick={() => {
            setQuery("");
            inputRef.current?.focus();
          }}
        >
          <X size={14} aria-hidden="true" strokeWidth={1.75} />
        </button>
      ) : (
        <span className="kbd" aria-hidden="true">
          <kbd>/</kbd><kbd>esc</kbd>
        </span>
      )}
    </div>
  );
}
