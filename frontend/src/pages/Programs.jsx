import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getBudgetOptions, PROGRAMS, TAG_RANK } from '../data/programs';
import { usePlatform } from '../context/PlatformContext';
import { coursesService } from '../services/domainServices';
import FilterBar, { FilterHead } from '../components/programs/FilterBar';
import ProgramRow from '../components/programs/ProgramRow';
import ProgramDetail from '../components/programs/ProgramDetail';
import {
  ChevronDownIcon,
  EmiCardIcon,
  EmptyFilterIcon,
  FormatSwitchIcon,
  MentorIcon,
} from '../components/programs/Icons';
import './programs.css';

const PAGE_SIZE = 5;

const HERO_TRUST_CARDS = [
  {
    title: '0% interest EMI',
    text: 'Pay monthly across your program',
    Icon: EmiCardIcon,
  },
  {
    title: 'Online or Hybrid',
    text: 'Choose the format that suits you',
    Icon: FormatSwitchIcon,
  },
  {
    title: 'Mentor support',
    text: 'Guidance from admission to graduation',
    Icon: MentorIcon,
  },
];

function mapLevelToCategory(level) {
  if (!level || level === 'All') return 'All';
  return level;
}

function matchesCategory(program, category) {
  if (!category || category === 'All') return true;
  if (category === 'Executive MBA') {
    return program.title.toLowerCase().includes('executive mba');
  }
  return (
    program.field === category ||
    program.level === category ||
    program.degree === category
  );
}

export default function Programs({
  initialLevel = 'All',
  initialSelectedId = null,
  selectionNonce = 0,
  onApplyProgram,
  mode = 'popular',
  headingTag,
}) {
  const { countryCode, currencyCode } = usePlatform();
  const budgetOptions = useMemo(() => getBudgetOptions(currencyCode), [currencyCode]);

  const HeadingTag = headingTag || (mode === 'popular' ? 'h2' : 'h1');
  const [category, setCategory] = useState(() => mapLevelToCategory(initialLevel));
  const [search, setSearch] = useState('');
  const [budget, setBudget] = useState(0);
  const [sortBy, setSortBy] = useState('recommended');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedId, setSelectedId] = useState(
    initialSelectedId !== null ? initialSelectedId : PROGRAMS[0]?.id ?? null
  );

  useEffect(() => {
    setBudget(0);
  }, [currencyCode]);

  const listTopRef = useRef(null);
  const detailRef = useRef(null);

  // Sync external navigation picks from Header / SearchOverlay
  useEffect(() => {
    if (selectionNonce === 0) return;
    setCategory(mapLevelToCategory(initialLevel));
    setSearch('');
    setBudget(0);
    setSortBy('recommended');
    if (initialSelectedId !== null && initialSelectedId !== undefined) {
      setSelectedId(initialSelectedId);
      const sorted = [...PROGRAMS].sort(
        (a, b) => (TAG_RANK[a.tag] ?? 3) - (TAG_RANK[b.tag] ?? 3)
      );
      const idx = sorted.findIndex((p) => p.id === initialSelectedId);
      setVisibleCount(idx >= PAGE_SIZE ? Math.ceil((idx + 1) / PAGE_SIZE) * PAGE_SIZE : PAGE_SIZE);
    } else {
      setVisibleCount(PAGE_SIZE);
    }
  }, [initialLevel, initialSelectedId, selectionNonce]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const tokens = q ? q.split(/\s+/) : [];
    const resolveFee = (prog) => coursesService.getCoursePriceForCountry(prog, countryCode).totalFee;

    const matched = PROGRAMS.filter((p) => {
      if (!matchesCategory(p, category)) return false;
      if (budget > 0 && resolveFee(p) > budget) return false;
      if (tokens.length > 0) {
        const haystack =
          `${p.title} ${p.university} ${p.field} ${p.level} ${p.degree} ${p.tagline}`.toLowerCase();
        if (!tokens.every((t) => haystack.includes(t))) return false;
      }
      return true;
    });

    return matched.sort((a, b) => {
      if (sortBy === 'fee-asc') return resolveFee(a) - resolveFee(b);
      if (sortBy === 'fee-desc') return resolveFee(b) - resolveFee(a);
      if (sortBy === 'duration-asc') return a.months - b.months || resolveFee(a) - resolveFee(b);
      if (sortBy === 'hybrid-first') {
        if (a.hybrid !== b.hybrid) return a.hybrid ? -1 : 1;
      }
      return (TAG_RANK[a.tag] ?? 3) - (TAG_RANK[b.tag] ?? 3);
    });
  }, [category, search, budget, sortBy, countryCode]);

  // Keep selectedId valid whenever filtered results change
  useEffect(() => {
    if (filtered.length === 0) {
      setSelectedId(null);
      return;
    }
    const exists = filtered.some((p) => p.id === selectedId);
    if (!exists) {
      setSelectedId(filtered[0].id);
    }
  }, [filtered, selectedId]);

  const selectedProgram = useMemo(
    () => filtered.find((p) => p.id === selectedId) || filtered[0] || null,
    [filtered, selectedId]
  );

  const isPopularHome = mode === 'popular';
  const effectivePageSize = isPopularHome ? 4 : PAGE_SIZE;

  const visiblePrograms = useMemo(
    () => filtered.slice(0, isPopularHome ? 4 : visibleCount),
    [filtered, isPopularHome, visibleCount]
  );

  const hasActiveFilters =
    category !== 'All' || Boolean(search.trim()) || budget > 0 || sortBy !== 'recommended';

  const filterKey = `${category}-${search}-${budget}-${sortBy}`;

  const handleCategoryChange = (value) => {
    setCategory(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleSearchChange = (value) => {
    setSearch(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleBudgetChange = (value) => {
    setBudget(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleSortChange = (value) => {
    setSortBy(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleResetFilters = () => {
    setCategory('All');
    setSearch('');
    setBudget(0);
    setSortBy('recommended');
    setVisibleCount(PAGE_SIZE);
  };

  const handleSelectRow = (program) => {
    setSelectedId(program.id);
    if (window.innerWidth <= 1000) {
      window.requestAnimationFrame(() => {
        detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  const allVisible = visiblePrograms.length >= filtered.length;
  const progressPercent =
    filtered.length > 0 ? Math.min(100, (visiblePrograms.length / filtered.length) * 100) : 0;

  const handleToggleShowMore = () => {
    if (allVisible) {
      setVisibleCount(PAGE_SIZE);
      window.requestAnimationFrame(() => {
        listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } else {
      setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, filtered.length));
    }
  };

  return (
    <div className="pg-page">
      <div className="pg-container">
        {!isPopularHome && (
          <section className="pg-hero" aria-label="Explore partner university programs">
            <span className="pg-orb pg-orb--1" aria-hidden="true" />
            <span className="pg-orb pg-orb--2" aria-hidden="true" />

            <div className="pg-hero-grid">
              <div className="pg-hero-copy">
                <span className="pg-eyebrow">
                  <span className="pg-eyebrow-dot" aria-hidden="true" />
                  Admissions open
                </span>
                <HeadingTag className="pg-hero-title">
                  Programs built around your career, not your calendar
                </HeadingTag>
                <p className="pg-hero-sub">
                  Programs from leading partner universities. Study online or in a hybrid format,
                  with 0% EMI on every program.
                </p>
              </div>

              <div className="pg-trust-list">
                {HERO_TRUST_CARDS.map(({ title, text, Icon }) => (
                  <div key={title} className="pg-trust-card">
                    <span className="pg-trust-icon" aria-hidden="true">
                      <Icon />
                    </span>
                    <div className="pg-trust-text">
                      <strong>{title}</strong>
                      <span>{text}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {isPopularHome && <FilterHead />}

        <div className={isPopularHome ? 'pg-explorer-shell pg-grid-mode' : undefined}>
          <FilterBar
            category={category}
            search={search}
            budget={budget}
            budgetOptions={budgetOptions}
            sortBy={sortBy}
            totalCount={filtered.length}
            hasActiveFilters={hasActiveFilters}
            onCategoryChange={handleCategoryChange}
            onSearchChange={handleSearchChange}
            onBudgetChange={handleBudgetChange}
            onSortChange={handleSortChange}
            onReset={handleResetFilters}
            showHeader={!isPopularHome}
          />

          <div ref={listTopRef} className="pg-list-anchor" />

          {filtered.length === 0 ? (
            <div className="pg-empty" role="status">
              <span className="pg-empty-icon" aria-hidden="true">
                <EmptyFilterIcon />
              </span>
              <p className="pg-empty-title">No programs match these filters.</p>
              <button type="button" className="pg-empty-btn" onClick={handleResetFilters}>
                Reset filters
              </button>
            </div>
          ) : (
            <>
              <div className="pg-layout">
                <div className="pg-list-col">
                  <div className="pg-list" aria-label="Programs list">
                    {visiblePrograms.map((program, idx) => (
                      <ProgramRow
                        key={`${filterKey}-${program.id}`}
                        program={program}
                        index={idx}
                        isSelected={!isPopularHome && selectedProgram?.id === program.id}
                        onSelect={isPopularHome ? undefined : handleSelectRow}
                        linkTo={isPopularHome ? `/courses/${program.slug}` : ''}
                        showViewDetails={isPopularHome}
                      />
                    ))}
                  </div>
                </div>

                {!isPopularHome && (
                  <div ref={detailRef} className="pg-detail-col">
                    <ProgramDetail program={selectedProgram} onApply={onApplyProgram} />
                  </div>
                )}
              </div>

              {isPopularHome ? (
                <div className="pg-show-more">
                  <div className="pg-show-more-info">
                    <p className="pg-progress-text">
                      Showing {visiblePrograms.length} popular of {filtered.length} total courses
                    </p>
                  </div>
                  <Link to="/courses" className="pg-show-more-btn">
                    <span>View all {PROGRAMS.length} courses</span>
                    <ChevronDownIcon className="pg-show-more-chev pg-chev-right" />
                  </Link>
                </div>
              ) : (
                filtered.length > PAGE_SIZE && (
                  <div className="pg-show-more">
                    <div className="pg-show-more-info">
                      <p className="pg-progress-text">
                        Showing {visiblePrograms.length} of {filtered.length} programs
                      </p>
                      <div className="pg-progress-track" aria-hidden="true">
                        <span
                          className="pg-progress-fill"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`pg-show-more-btn${allVisible ? ' is-expanded' : ''}`}
                      onClick={handleToggleShowMore}
                    >
                      <span>{allVisible ? 'Show less' : 'Show more programs'}</span>
                      <ChevronDownIcon className="pg-show-more-chev" />
                    </button>
                  </div>
                )
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
