import { SORT_OPTIONS } from "../../utils/sort.js";

export function SortSelect({ value, onChange, disabled = false }) {
  return (
    <label className="sort">
      <span className="sortlabel">Sort:</span>
      <select
        id="sort-select"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Sort tools"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.id} value={option.id}>{option.label}</option>
        ))}
      </select>
      <span className="scaret" aria-hidden="true">▾</span>
    </label>
  );
}
