import { groupCategories } from "../../utils/categoryGroups.js";
import { EDITORS_PICK_ID } from "../../utils/summary.js";

/**
 * The desktop rail (grouped contents) and the mobile category pills.
 * Both modes share the same category state; CSS shows one at a time.
 *
 * @param {{
 *   mode: "rail" | "chips",
 *   categories: Array<{ id: string, name: string, count: number, description?: string }>,
 *   activeCategory: string,
 *   onSelectCategory: (id: string) => void,
 *   totalTools: number|null,
 *   disabled?: boolean
 * }} props
 */
export function CategoryNav({ mode, categories, activeCategory, onSelectCategory, totalTools, disabled = false }) {
  const real = (categories || []).filter((category) => category.id !== EDITORS_PICK_ID);
  const pick = (categories || []).find((category) => category.id === EDITORS_PICK_ID);
  const groups = groupCategories(real);
  const ordered = groups.flatMap((group) => group.items);

  if (mode === "chips") {
    return (
      <nav className="chips" aria-label="Categories">
        <button
          type="button"
          className="chip"
          aria-pressed={activeCategory === "all"}
          disabled={disabled}
          onClick={() => onSelectCategory("all")}
        >
          All tools <span className="n">{totalTools ?? ""}</span>
        </button>
        {pick && (
          <button
            type="button"
            className="chip"
            aria-pressed={activeCategory === EDITORS_PICK_ID}
            disabled={disabled}
            onClick={() => onSelectCategory(EDITORS_PICK_ID)}
          >
            Editor’s Pick <span className="n">{pick.count}</span>
          </button>
        )}
        {ordered.map((category) => (
          <button
            key={category.id}
            type="button"
            className="chip"
            aria-pressed={activeCategory === category.id}
            disabled={disabled}
            onClick={() => onSelectCategory(category.id)}
            title={category.description || category.name}
          >
            {category.name} <span className="n">{category.count}</span>
          </button>
        ))}
      </nav>
    );
  }

  return (
    <aside className="rail" aria-label="Categories">
      <h2 className="smallcaps">Contents</h2>
      <button
        type="button"
        className={`cat${activeCategory === "all" ? " active" : ""}`}
        aria-pressed={activeCategory === "all"}
        disabled={disabled}
        onClick={() => onSelectCategory("all")}
      >
        <span className="cdot" aria-hidden="true" />All tools <span className="lead" /><span className="n">{totalTools ?? ""}</span>
      </button>
      {pick && (
        <button
          type="button"
          className={`cat${activeCategory === EDITORS_PICK_ID ? " active" : ""}`}
          aria-pressed={activeCategory === EDITORS_PICK_ID}
          disabled={disabled}
          onClick={() => onSelectCategory(EDITORS_PICK_ID)}
        >
          <span className="cdot" aria-hidden="true" />Editor’s Pick <span className="lead" /><span className="n">{pick.count}</span>
        </button>
      )}
      {groups.map((group) => (
        <div className="railgroup" key={group.label}>
          <p className="smallcaps">{group.label}</p>
          {group.items.map((category) => (
            <button
              key={category.id}
              type="button"
              className={`cat${activeCategory === category.id ? " active" : ""}`}
              aria-pressed={activeCategory === category.id}
              disabled={disabled}
              onClick={() => onSelectCategory(category.id)}
              title={category.description || category.name}
            >
              <span className="cdot" aria-hidden="true" />{category.name} <span className="lead" /><span className="n">{category.count}</span>
            </button>
          ))}
        </div>
      ))}
    </aside>
  );
}
