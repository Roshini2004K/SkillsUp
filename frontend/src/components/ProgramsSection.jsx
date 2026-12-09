import { useMemo } from 'react';
import {
  BUDGET_OPTIONS,
  PROGRAM_FIELDS,
  PROGRAM_LEVELS,
  PROGRAMS,
  TAG_RANK,
  formatINR,
} from '../data/programs';
import Reveal from './Reveal';
import FilterDropdown from './FilterDropdown';
import RippleLink from './RippleLink';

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
  const filtered = useMemo(() => {
    return PROGRAMS.filter(
      (p) =>
        (level === 'All' || p.level === level) &&
        (field === 'All fields' || p.field === field) &&
        (!budget || p.fee <= budget)
    ).sort((x, y) => TAG_RANK[x.tag] - TAG_RANK[y.tag]);
  }, [level, field, budget]);

  const filterKey = `${level}-${field}-${budget}`;

  return (
    <section id="programs">
      <div className="wrap">
        <Reveal className="head">
          <div className="eyebrow">Programs</div>
          <h2>Choose the program that fits your career</h2>
          <p className="sub">
            Pick a level, a field and a budget. Popular and trending programs come first.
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
            options={BUDGET_OPTIONS}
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
            filtered.map((p, i) => (
              <article
                key={`${filterKey}-${p.id}`}
                className="card"
                style={{ animationDelay: `${i * 45}ms` }}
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
                    {formatINR(p.fee)}
                    <br />
                    <span className="emi2">or {formatINR(p.fee / p.months)}/mo at 0% EMI</span>
                  </span>
                  <RippleLink
                    className="card-apply"
                    rippleTone="brand"
                    href={`/apply?course=${encodeURIComponent(p.slug)}`}
                  >
                    Apply Now →
                  </RippleLink>
                </div>
              </article>
            ))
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
