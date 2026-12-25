import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BUDGET_OPTIONS } from '../../data/programs';
import { usePublishedCourses } from '../../services/domainServices';
import { ChevronDownIcon, CloseIcon, SearchIcon } from './Icons';

export const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'fee-asc', label: 'Fee: Low to High' },
  { value: 'fee-desc', label: 'Fee: High to Low' },
  { value: 'duration-asc', label: 'Duration: Shortest first' },
];

export function FilterHead() {
  return (
    <div className="pg-filter-head">
      <div className="pg-filter-eyebrow">FIND YOUR DIRECTION</div>
      <h2 className="pg-filter-heading">Find the Right Program for Your Goals</h2>
      <p className="pg-filter-sub">
        Explore academic pathways designed to support your educational and professional
        development.
      </p>
    </div>
  );
}

export default function FilterBar({
  category,
  categories,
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
  showHeader = true,
}) {
  const { metadata } = usePublishedCourses();
  const categoryPills = useMemo(() => {
    if (Array.isArray(categories) && categories.length > 0) return categories;
    const items = [
      { id: 'All', label: 'All' },
      ...metadata.qualifications.map((q) => ({ id: q, label: q })),
      ...metadata.fields
        .filter((f) => !metadata.qualifications.includes(f))
        .map((f) => ({ id: f, label: f })),
    ];
    return items;
  }, [categories, metadata.qualifications, metadata.fields]);

  const pillsRef = useRef(null);
  const [indicatorStyle, setIndicatorStyle] = useState(null);

  useLayoutEffect(() => {
    const updateIndicator = () => {
      const container = pillsRef.current;
      if (!container) return;
      const activeEl = container.querySelector('.pg-cat-pill.is-active');
      if (!activeEl) {
        setIndicatorStyle(null);
        return;
      }
      setIndicatorStyle({
        width: `${activeEl.offsetWidth}px`,
        height: `${activeEl.offsetHeight}px`,
        transform: `translate3d(${activeEl.offsetLeft}px, ${activeEl.offsetTop}px, 0)`,
      });
    };

    updateIndicator();
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [category, categoryPills]);

  return (
    <section className="pg-filter-section" aria-label="Filter programs">
      {showHeader && <FilterHead />}

      <div className="pg-filter-card">
        <div ref={pillsRef} className="pg-cat-pills" role="group" aria-label="Program categories">
          {indicatorStyle && (
            <span className="pg-cat-indicator" aria-hidden="true" style={indicatorStyle} />
          )}
          {categoryPills.map((pill) => {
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
