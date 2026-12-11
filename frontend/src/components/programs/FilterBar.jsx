import { BUDGET_OPTIONS } from '../../data/programs';
import { ChevronDownIcon, CloseIcon, SearchIcon } from './Icons';

export const CATEGORY_PILLS = [
  { id: 'All', label: 'All' },
  { id: 'Executive MBA', label: 'Executive MBA' },
  { id: 'MBA Specializations', label: 'MBA Specializations' },
  { id: 'Postgraduate Diplomas', label: 'Postgraduate Diplomas' },
  { id: 'Management', label: 'Management' },
  { id: 'Finance', label: 'Finance' },
  { id: 'Analytics & AI', label: 'Analytics & AI' },
  { id: 'Marketing', label: 'Marketing' },
  { id: 'Technology', label: 'Technology' },
  { id: 'Hybrid', label: 'Hybrid' },
];

export const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'fee-asc', label: 'Fee: Low to High' },
  { value: 'fee-desc', label: 'Fee: High to Low' },
  { value: 'duration-asc', label: 'Duration: Shortest first' },
  { value: 'hybrid-first', label: 'Hybrid available first' },
];

export default function FilterBar({
  category,
  search,
  budget,
  budgetOptions = BUDGET_OPTIONS,
  sortBy,
  totalCount,
  hasActiveFilters,
  onCategoryChange,
  onSearchChange,
  onBudgetChange,
  onSortChange,
  onReset,
}) {
  return (
    <section className="pg-filter-section" aria-label="Filter programs">
      <div className="pg-filter-head">
        <div className="pg-filter-eyebrow">FIND YOUR DIRECTION</div>
        <h2 className="pg-filter-heading">Find the Right Program for Your Goals</h2>
        <p className="pg-filter-sub">
          Explore academic pathways designed to support your educational and professional
          development.
        </p>
      </div>

      <div className="pg-filter-card">
        <div className="pg-cat-pills" role="group" aria-label="Program categories">
          {CATEGORY_PILLS.map((pill) => {
            const isActive = category === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                className={`pg-cat-pill${isActive ? ' is-active' : ''}`}
                aria-pressed={isActive}
                onClick={() => onCategoryChange(pill.id)}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <div className="pg-filter-controls">
          <div className="pg-field-group">
            <label className="pg-field-label" htmlFor="pg-search-input">
              Search Programs
            </label>
            <div className="pg-search-wrap">
              <SearchIcon className="pg-search-ic" />
              <input
                id="pg-search-input"
                type="search"
                className="pg-search-input"
                placeholder="Filter by title, specialization, or degree..."
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="pg-search-clear"
                  aria-label="Clear search"
                  onClick={() => onSearchChange('')}
                >
                  <CloseIcon />
                </button>
              )}
            </div>
          </div>

          <div className="pg-field-group">
            <label className="pg-field-label" htmlFor="pg-budget-select">
              Budget Range
            </label>
            <div className="pg-select-wrap">
              <select
                id="pg-budget-select"
                className="pg-select"
                value={budget}
                onChange={(e) => onBudgetChange(Number(e.target.value))}
              >
                {budgetOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pg-select-chev" />
            </div>
          </div>

          <div className="pg-field-group">
            <label className="pg-field-label" htmlFor="pg-sort-select">
              Sort By
            </label>
            <div className="pg-select-wrap">
              <select
                id="pg-sort-select"
                className="pg-select"
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value)}
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pg-select-chev" />
            </div>
          </div>
        </div>
      </div>

      <div className="pg-results-meta">
        <p className="pg-results-count" aria-live="polite">
          {totalCount} {totalCount === 1 ? 'program' : 'programs'} found
        </p>
        {hasActiveFilters && (
          <button type="button" className="pg-reset-btn" onClick={onReset}>
            Clear all filters
          </button>
        )}
      </div>
    </section>
  );
}
