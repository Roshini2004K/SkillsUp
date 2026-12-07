import { FIELD_META, computeMonthlyEmi, formatINR } from '../../data/programs';
import { FieldIcon, GradCapIcon, LaptopIcon } from './Icons';

function getBadgeTone(tag) {
  if (tag === 'Most popular') return 'gold';
  if (tag === 'Trending') return 'purple';
  if (tag === 'New') return 'mint';
  return 'neutral';
}

export default function ProgramRow({ program, index, isSelected, onSelect }) {
  const fieldMeta = FIELD_META[program.field] || FIELD_META.Management;
  const [gradStart, gradEnd] = fieldMeta.gradient;
  const monthlyEmi = computeMonthlyEmi(program.fee, program.months);
  const badgeLabel = program.tag || program.field;
  const badgeTone = getBadgeTone(program.tag);
  const monogram = program.university.trim().charAt(0).toUpperCase();

  return (
    <div
      className="pg-row-wrap"
      style={{ '--pg-stagger': `${(index % 5) * 65}ms` }}
    >
      <button
        type="button"
        className={`pg-row${isSelected ? ' is-selected' : ''}`}
        aria-pressed={isSelected}
        style={{
          '--pg-grad-start': gradStart,
          '--pg-grad-end': gradEnd,
        }}
        onClick={() => onSelect(program)}
      >
        <span className="pg-row-accent" aria-hidden="true" />

        <span className="pg-row-icon" aria-hidden="true">
          <FieldIcon name={fieldMeta.icon} />
        </span>

        <span className="pg-row-main">
          <span className="pg-row-meta-top">
            <span className={`pg-badge pg-badge--${badgeTone}`}>{badgeLabel}</span>
            <span className="pg-row-uni">
              <span className="pg-uni-monogram" aria-hidden="true">
                {monogram}
              </span>
              <span className="pg-uni-name">{program.university}</span>
            </span>
          </span>

          <span className="pg-row-title">{program.title}</span>
          <span className="pg-row-tagline">{program.tagline}</span>

          <span className="pg-row-chips">
            <span className="pg-chip">{program.degree}</span>
            <span className="pg-chip">{program.months} months</span>
            <span className="pg-chip pg-chip--icon">
              <LaptopIcon />
              Online
            </span>
            {program.hybrid && (
              <span className="pg-chip pg-chip--hybrid">
                <GradCapIcon />
                Hybrid
              </span>
            )}
          </span>
        </span>

        <span className="pg-row-price">
          <span className="pg-fee-label">TOTAL FEE</span>
          <span className="pg-fee-amount">{formatINR(program.fee)}</span>
          <span className="pg-emi-pill">{formatINR(monthlyEmi)}/mo · 0% EMI</span>
        </span>
      </button>
    </div>
  );
}
