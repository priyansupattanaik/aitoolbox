import { SITE_CONFIG } from "../../config/site.js";
import { CountUp } from "../nocturne-motion.tsx";

/**
 * @param {{
 *   totalTools: number|null,
 *   totalCategories: number|null,
 *   pickCount: number|null
 * }} props
 */
export function Footer({ totalTools, totalCategories, pickCount }) {
  const author = String(SITE_CONFIG.author || "").toUpperCase();
  return (
    <footer className="sitefoot">
      <div className="wrap">
        <div className="bigserif" aria-hidden="true">ai toolbox</div>
        <div className="stats">
          <span><b><CountUp to={totalTools ?? 852} /></b> tools indexed</span>
          <span><b>{totalCategories ?? 20}</b> categories</span>
          <span><b>{pickCount ?? 8}</b> editor’s picks</span>
        </div>
        <div className="footrow">
          <span className="c1">CURATED AND MAINTAINED BY {author}</span>
          <span className="c1">PRESS / TO SEARCH — ESC TO CLEAR</span>
        </div>
      </div>
    </footer>
  );
}
