import React from "react";

/**
 * Desktop sidebar or the native selector used below 1024px.
 * Both modes share the same category state. CSS hides the one that does not fit.
 *
 * @param {{
 *   mode: "sidebar" | "select",
 *   categories: Array<{ id: string, name: string, count: number, description?: string }>,
 *   activeCategory: string,
 *   onSelectCategory: (id: string) => void,
 *   totalTools: number|null,
 *   disabled?: boolean
 * }} props
 */
export function CategoryNav({ mode, categories, activeCategory, onSelectCategory, totalTools, disabled = false }) {
  if (mode === "select") {
    return (
      <div className="category-select-wrap">
        <label className="category-select-label" htmlFor="category-select">
          <span aria-hidden="true">Category</span>
          <span className="sr-only">Filter by category</span>
        </label>
        <select
          id="category-select"
          className="category-select"
          value={activeCategory}
          aria-label="Filter by category"
          disabled={disabled}
          onChange={(event) => onSelectCategory(event.target.value)}
        >
          <option value="all">{totalTools == null ? "All categories" : `All categories (${totalTools})`}</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name} ({category.count})
            </option>
          ))}
        </select>
      </div>
    );
  }

  const items = [{ id: "all", name: "All tools", count: totalTools }, ...categories];
  return (
    <nav className="category-nav" aria-label="Categories">
      <h2 className="category-nav-title">Categories</h2>
      <ul className="category-list">
        {items.map((category) => {
          const active = category.id === activeCategory;
          return (
            <li key={category.id}>
              <button
                type="button"
                className={`category-item${active ? " is-active" : ""}`}
                aria-pressed={active}
                disabled={disabled}
                onClick={() => onSelectCategory(category.id)}
                onFocus={(event) => event.currentTarget.scrollIntoView({ block: "nearest" })}
                title={category.description || category.name}
              >
                <span className="category-name">{category.name}</span>
                <span className="category-count">{category.count == null ? "" : category.count}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
