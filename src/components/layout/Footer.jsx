import React from "react";
import { SITE_CONFIG } from "../../config/site.js";
import { footerCountLabel } from "../../utils/formatters.js";

/**
 * @param {{
 *   totalTools: number,
 *   totalCategories: number
 * }} props
 */
export function Footer({ totalTools, totalCategories }) {
  return (
    <footer className="site-footer">
      <div className="footer-content">
        <div className="footer-meta">
          <p className="footer-title">{SITE_CONFIG.title}</p>
          <p className="footer-counts">{totalTools == null ? "Loading the directory." : footerCountLabel(totalTools, totalCategories)}</p>
          <p className="footer-curation">Curated and maintained by {SITE_CONFIG.author}.</p>
        </div>
        <div className="footer-shortcuts">
          <span className="shortcut-pill">
            <kbd className="kbd-key">/</kbd> Search
          </span>
          <span className="shortcut-pill">
            <kbd className="kbd-key">Esc</kbd> Clear search
          </span>
        </div>
      </div>
    </footer>
  );
}
