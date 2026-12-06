import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Compact page controls for the directory. Hidden when the result set is one page.
 *
 * @param {{ page: number, totalPages: number, onPage: (page: number) => void }} props
 */
export function DirectoryPagination({ page, totalPages, onPage }) {
  if (totalPages <= 1) return null;
  const options = [];
  for (let number = 1; number <= totalPages; number += 1) options.push(number);

  return (
    <nav className="page-nav" aria-label="Directory pages">
      <button
        type="button"
        className="page-nav-btn"
        disabled={page <= 1}
        aria-label="Previous page"
        onClick={() => onPage(page - 1)}
      >
        <ChevronLeft size={16} aria-hidden="true" strokeWidth={1.75} />
        Previous
      </button>
      <div className="page-nav-status">
        <span>Page</span>
        <select
          id="directory-page"
          aria-label="Choose page"
          value={page}
          onChange={(event) => onPage(Number(event.target.value))}
        >
          {options.map((number) => (
            <option key={number} value={number}>{number}</option>
          ))}
        </select>
        <span>of {totalPages}</span>
      </div>
      <button
        type="button"
        className="page-nav-btn"
        disabled={page >= totalPages}
        aria-label="Next page"
        onClick={() => onPage(page + 1)}
      >
        Next
        <ChevronRight size={16} aria-hidden="true" strokeWidth={1.75} />
      </button>
    </nav>
  );
}
