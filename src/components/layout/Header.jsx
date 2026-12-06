import React from "react";
import { SITE_CONFIG } from "../../config/site.js";

export function Header({ totalTools, totalCategories, onBrandClick }) {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <a href="/" className="brand" onClick={(e) => { e.preventDefault(); onBrandClick(); }}>
          <img src="/favicon.svg" alt="" width="20" height="20" />
          <span>AI ToolBox</span>
        </a>
        <p className="header-counts">
          {totalTools == null ? "Loading tools" : (
            <>
              <span className="header-count">{totalTools}</span> {totalTools === 1 ? "tool" : "tools"}
              <span className="header-dot" aria-hidden="true"> · </span>
              <span className="header-count">{totalCategories}</span> {totalCategories === 1 ? "category" : "categories"}
            </>
          )}
        </p>
        {SITE_CONFIG.githubUrl && (
          <a className="header-link" href={SITE_CONFIG.githubUrl} target="_blank" rel="noopener noreferrer">GitHub</a>
        )}
      </div>
    </header>
  );
}
