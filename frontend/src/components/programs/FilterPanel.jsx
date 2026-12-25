import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';

const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'duration', label: 'Duration' },
  { value: 'fees-asc', label: 'Fees low to high' },
  { value: 'seats-desc', label: 'Seats available' },
];

/**
 * FilterPanel for "Find the Right Programme for You".
 * Contains dynamic level pills, debounced search, 4-column dropdowns, and result/sort bar.
 */
export default function FilterPanel({
  filters,
  options,
  resultCount,
  hasActiveFilters,
  onFilterChange,
  onClearFilters,
}) {
  const [searchInput, setSearchInput] = useState(filters.search || '');
  const levelTabs = [
    { value: 'All', label: 'All Levels' },
    ...((options?.levels || []).map((lvl) => ({ value: lvl, label: lvl }))),
  ];

  useEffect(() => {
    setSearchInput(filters.search || '');
  }, [filters.search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== filters.search) {
        onFilterChange('search', searchInput);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, filters.search, onFilterChange]);

  return (
    <div className="fp-filter-panel">
      {/* a) Dynamic level tabs */}
      <div className="fp-level-tabs" role="group" aria-label="Filter by qualification level">
        {levelTabs.map((tab) => {
          const isActive = filters.level === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              className={`fp-level-tab${isActive ? ' is-active' : ''}`}
              aria-pressed={isActive}
              onClick={() => onFilterChange('level', tab.value)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* b) Full-width debounced search bar */}
      <div className="fp-search-wrap">
        <label htmlFor="fp-search-input" className="fp-visually-hidden">
          Search programme, specialization or university
        </label>
        <span className="fp-search-icon" aria-hidden="true">
          <Search size={18} strokeWidth={2.2} />
        </span>
        <input
          id="fp-search-input"
          type="search"
          className="fp-search-input"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search degree, certificate, programme, specialization or university"
        />
      </div>

      {/* c) 4-column grid of dropdowns */}
      <div className="fp-dropdown-grid">
        <label className="fp-select-box" htmlFor="fp-filter-category">
          <span className="fp-select-box__label">Study area</span>
          <select
            id="fp-filter-category"
            className="fp-select-box__select"
            value={filters.category}
            onChange={(e) => onFilterChange('category', e.target.value)}
          >
            <option value="All">All study areas</option>
            {options.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </label>

        <label className="fp-select-box" htmlFor="fp-filter-university">
          <span className="fp-select-box__label">University</span>
          <select
            id="fp-filter-university"
            className="fp-select-box__select"
            value={filters.university}
            onChange={(e) => onFilterChange('university', e.target.value)}
          >
            <option value="All">All universities</option>
            {options.universities.map((uni) => (
              <option key={uni} value={uni}>
                {uni}
              </option>
            ))}
          </select>
        </label>

        <label className="fp-select-box" htmlFor="fp-filter-duration">
          <span className="fp-select-box__label">Duration</span>
          <select
            id="fp-filter-duration"
            className="fp-select-box__select"
            value={filters.duration}
            onChange={(e) => onFilterChange('duration', e.target.value)}
          >
            <option value="All">Any duration</option>
            {options.durations.map((months) => (
              <option key={months} value={String(months)}>
                {months} months
              </option>
            ))}
          </select>
        </label>

        <label className="fp-select-box" htmlFor="fp-filter-mode">
          <span className="fp-select-box__label">Learning mode</span>
          <select
            id="fp-filter-mode"
            className="fp-select-box__select"
            value={filters.mode}
            onChange={(e) => onFilterChange('mode', e.target.value)}
          >
            <option value="All">All modes</option>
            {options.modes.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* d) Bottom bar */}
      <div className="fp-filter-bottom">
        <p className="fp-result-count" aria-live="polite" aria-atomic="true">
          <strong>{resultCount}</strong> {resultCount === 1 ? 'programme' : 'programmes'} found
        </p>

        <div className="fp-filter-actions">
          {hasActiveFilters && (
            <button
              type="button"
              className="fp-clear-link"
              onClick={onClearFilters}
            >
              Clear filters
            </button>
          )}

          <label className="fp-sort-wrap" htmlFor="fp-sort-select">
            <span className="fp-visually-hidden">Sort programmes</span>
            <select
              id="fp-sort-select"
              className="fp-sort-select"
              value={filters.sort}
              onChange={(e) => onFilterChange('sort', e.target.value)}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  Sort: {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </div>
  );
}
