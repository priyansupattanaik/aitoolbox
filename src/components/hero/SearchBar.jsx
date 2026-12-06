import React, { useEffect, useRef } from "react";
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
 *   disabled?: boolean
 * }} props
 */
export function SearchBar({ query, setQuery, disabled = false }) {
  const inputRef = useRef(null);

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

  return (
    <div className="search-bar-shell">
      <div className="search-bar-inner">
        <Search size={18} className="search-icon" aria-hidden="true" strokeWidth={1.75} />
        <input
          ref={inputRef}
          id="search-input"
          type="search"
          value={query}
          placeholder="Search tools..."
          autoComplete="off"
          spellCheck="false"
          aria-label="Search tools by name, description or category"
          disabled={disabled}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query ? (
          <button
            type="button"
            className="search-clear-btn"
            aria-label="Clear search query"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
          >
            <X size={16} aria-hidden="true" strokeWidth={1.75} />
          </button>
        ) : (
          <div className="search-shortcut-badge" aria-hidden="true">
            <kbd className="kbd-mini">/</kbd>
          </div>
        )}
      </div>
    </div>
  );
}
