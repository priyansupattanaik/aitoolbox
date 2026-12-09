import { SORT_OPTIONS } from "../../utils/sort.js";

export function SortSelect({ value, onChange, disabled = false }) {
  return (
    <label className="inline-flex items-center gap-xs min-h-11">
      <span className="sr-only">Sort</span>
      <select
        id="sort-select"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Sort resources"
        className="bg-surface-container border border-border-hairline rounded-md text-on-surface font-label text-label-sm px-sm sm:px-md min-h-11 max-w-[160px] sm:max-w-[220px] focus:border-brand-blue focus:ring-0 focus:outline-none"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.id} value={option.id}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}