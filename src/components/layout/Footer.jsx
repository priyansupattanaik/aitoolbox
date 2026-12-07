import { SITE_CONFIG } from "../../config/site.js";

/**
 * @param {{
 *   totalTools: number|null,
 *   totalCategories: number|null,
 *   pickCount: number|null
 * }} props
 */
export function Footer({ totalTools, totalCategories, pickCount }) {
  const author = String(SITE_CONFIG.author || "").trim();
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="foot-top">
          <p className="foot-brand">ai toolbox<i>.</i></p>
          <ul className="foot-stats">
            <li><b>{totalTools ?? "—"}</b> tools indexed</li>
            <li><b>{totalCategories ?? "—"}</b> categories</li>
            <li><b>{pickCount ?? "—"}</b> editor’s picks</li>
          </ul>
        </div>
        <div className="foot-bottom">
          <span>© {year}{author ? ` · Curated by ${author}` : ""}</span>
          <span className="hide-s">Press <kbd>/</kbd> to search · <kbd>Esc</kbd> to clear</span>
        </div>
      </div>
    </footer>
  );
}
