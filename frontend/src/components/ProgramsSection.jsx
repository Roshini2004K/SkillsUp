import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getBudgetOptions,
  PROGRAM_FIELDS,
  PROGRAM_LEVELS,
  PROGRAMS,
  TAG_RANK,
} from '../data/programs';
import { getFeeListNotice } from '../data/fees.config';
import { usePlatform } from '../context/PlatformContext';
import { formatCurrencyAmount } from '../services/countryCurrencyService';
import { coursesService } from '../services/domainServices';
import Reveal from './Reveal';
import FilterDropdown from './FilterDropdown';
import RippleLink from './RippleLink';
import { navigateFromCardClick } from '../utils/cardNavigation';

const FIELD_OPTIONS = [
  { value: 'All fields', label: 'All fields' },
  ...PROGRAM_FIELDS.map((f) => ({ value: f, label: f })),
];

export default function ProgramsSection({
  level,
  field,
  budget,
  openDropdown,
  onOpenDropdownChange,
  onLevelChange,
  onFieldChange,
  onBudgetChange,
}) {
  const navigate = useNavigate();
  const { countryCode, currencyCode } = usePlatform();
  const budgetOptions = useMemo(() => getBudgetOptions(currencyCode), [currencyCode]);

  const filtered = useMemo(() => {
    const resolveFee = (prog) => coursesService.getCoursePriceForCountry(prog, countryCode).totalFee;
    return PROGRAMS.filter(
      (p) =>
        (level === 'All' || p.level === level) &&
        (field === 'All fields' || p.field === field) &&
        (!budget || resolveFee(p) <= budget)
    ).sort((x, y) => TAG_RANK[x.tag] - TAG_RANK[y.tag]);
  }, [level, field, budget, countryCode]);

  const filterKey = `${level}-${field}-${budget}-${currencyCode}`;

  return (
    <section id="programs">
      <div className="wrap">
        <Reveal className="head">
          <div className="eyebrow">Programs</div>
          <h2>Choose the program that fits your career</h2>
          <p className="sub">
            Pick a level, a field and a budget. Popular and trending programs come first.{' '}
            {getFeeListNotice(currencyCode)}
          </p>
        </Reveal>

        <div className="filters">
          <div className="tabs" id="tabs" role="group" aria-label="Level">
            {PROGRAM_LEVELS.map((tabLevel) => (
              <button
                key={tabLevel}
                type="button"
                className="tab"
                aria-pressed={level === tabLevel}
                onClick={() => onLevelChange(tabLevel)}
              >
                {tabLevel}
              </button>
            ))}
          </div>

          <FilterDropdown
            id="fld"
            label="Field"
            options={FIELD_OPTIONS}
            value={field}
            isOpen={openDropdown === 'field'}
            onToggle={() => onOpenDropdownChange(openDropdown === 'field' ? null : 'field')}
            onClose={() => onOpenDropdownChange(null)}
            onSelect={(nextField) => onFieldChange(nextField)}
          />

          <FilterDropdown
            id="bud"
            label="Budget"
            options={budgetOptions}
            value={budget}
            isOpen={openDropdown === 'budget'}
            onToggle={() => onOpenDropdownChange(openDropdown === 'budget' ? null : 'budget')}
            onClose={() => onOpenDropdownChange(null)}
            onSelect={(nextBudget) => onBudgetChange(Number(nextBudget))}
          />
        </div>

        <p className="count" id="cnt" aria-live="polite">
          {filtered.length} program{filtered.length === 1 ? '' : 's'} found
        </p>

        <div className="grid" id="grid">
          {filtered.length > 0 ? (
            filtered.map((p, i) => {
              const pricing = coursesService.getCoursePriceForCountry(p, countryCode);
              return (
                <article
                  key={`${filterKey}-${p.id}`}
                  className="card"
                  style={{ animationDelay: `${i * 45}ms`, cursor: 'pointer' }}
                  onClick={(e) => navigateFromCardClick(e, navigate, `/courses/${p.slug}`)}
                >
                  {p.tag && (
                    <span
                      className={`tag${
                        p.tag === 'Most popular' ? ' pop' : p.tag === 'New' ? ' new' : ''
                      }`}
                    >
                      {p.tag}
                    </span>
                  )}
                  <h3>{p.title}</h3>
                  <p className="meta">
                    {p.level === 'MBA' ? 'Master’s degree' : 'Postgraduate diploma'} · {p.months}{' '}
                    months · online
                  </p>
                  <div className="price">
                    <span>
                      {formatCurrencyAmount(pricing.totalFee, countryCode)}
                      <br />
                      <span className="emi2">
                        or {formatCurrencyAmount(pricing.monthlyEmi, countryCode)}/mo at 0% EMI
                      </span>
                    </span>
                    <RippleLink
                      className="card-apply"
                      rippleTone="brand"
                      href={`/apply?course=${encodeURIComponent(p.slug)}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/apply?course=${encodeURIComponent(p.slug)}`);
                      }}
                    >
                      Apply Now →
                    </RippleLink>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="empty">
              No programs match these filters. Try a different field or budget.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
