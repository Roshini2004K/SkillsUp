import { Link } from 'react-router-dom';
import { FIELD_META } from '../../data/programs';
import { usePlatform } from '../../context/PlatformContext';
import { formatCurrencyAmount } from '../../services/countryCurrencyService';
import { coursesService } from '../../services/domainServices';
import { CompareIcon, FieldIcon, GradCapIcon, HeartIcon, LaptopIcon } from './Icons';

function getBadgeTone(tag) {
  if (tag === 'Most popular') return 'gold';
  if (tag === 'Trending') return 'purple';
  if (tag === 'New') return 'mint';
  return 'neutral';
}

export default function ProgramRow({
  program,
  index = 0,
  isSelected = false,
  onSelect,
  linkTo = '',
  showViewDetails = false,
  isWishlisted = false,
  onToggleWishlist,
  isCompared = false,
  onToggleCompare,
}) {
  const { countryCode } = usePlatform();
  const fieldMeta = FIELD_META[program.field] || FIELD_META.Management;
  const [gradStart, gradEnd] = fieldMeta.gradient;
  const pricing = coursesService.getCoursePriceForCountry(program, countryCode);
  const badgeLabel = program.tag || program.field;
  const badgeTone = getBadgeTone(program.tag);
  const monogram = program.university.trim().charAt(0).toUpperCase();

  const innerContent = (
    <>
      <span className="pg-row-top">
        <span className="pg-row-accent" aria-hidden="true" />
        <span className="sp-icon-box pg-row-icon" aria-hidden="true">
          <FieldIcon name={fieldMeta.icon} />
        </span>
        <span className="pg-row-meta-top">
          <span className={`pg-badge pg-badge--${badgeTone}`}>{badgeLabel}</span>
          {isSelected && !linkTo && <span className="pg-selected-pill">Selected</span>}
        </span>
      </span>

      <span className="pg-row-main">
        <span className="pg-row-cat-chip">{program.field}</span>

        <span className="pg-row-uni">
          <span className="pg-uni-monogram" aria-hidden="true">
            {monogram}
          </span>
          <span className="pg-uni-name">{program.university}</span>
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
        <span className="pg-fee-wrap">
          <span className="pg-fee-label">TOTAL FEE ({pricing.currency})</span>
          <span className="pg-fee-amount">
            {formatCurrencyAmount(pricing.totalFee, countryCode)}
          </span>
          <span className="pg-emi-pill">
            {formatCurrencyAmount(pricing.monthlyEmi, countryCode)}/mo · 0% EMI
          </span>
        </span>
        {showViewDetails && (
          <span className="pg-view-details">
            View details <span className="pg-arrow" aria-hidden="true">→</span>
          </span>
        )}
      </span>
    </>
  );

  return (
    <div
      className="pg-row-wrap"
      style={{ '--pg-stagger': `${(index % 5) * 65}ms` }}
    >
      {linkTo ? (
        <Link
          to={linkTo}
          className={`pg-row pg-row--link${isSelected ? ' is-selected' : ''}`}
          style={{
            '--pg-grad-start': gradStart,
            '--pg-grad-end': gradEnd,
          }}
        >
          {innerContent}
        </Link>
      ) : (
        <button
          type="button"
          className={`pg-row${isSelected ? ' is-selected' : ''}`}
          aria-pressed={isSelected}
          style={{
            '--pg-grad-start': gradStart,
            '--pg-grad-end': gradEnd,
          }}
          onClick={() => onSelect?.(program)}
        >
          {innerContent}
        </button>
      )}

      {(onToggleWishlist || onToggleCompare) && (
        <div className="sp-card-utility" aria-label={`Quick actions for ${program.title}`}>
          {onToggleWishlist && (
            <button
              type="button"
              className={`sp-utility-btn${isWishlisted ? ' is-active' : ''}`}
              onClick={() => onToggleWishlist(program.slug || program.id)}
              aria-pressed={isWishlisted}
            >
              <HeartIcon filled={isWishlisted} />
              <span>{isWishlisted ? 'Saved' : 'Save'}</span>
            </button>
          )}
          {onToggleCompare && (
            <button
              type="button"
              className={`sp-utility-btn${isCompared ? ' is-active' : ''}`}
              onClick={() => onToggleCompare(program.id)}
              aria-pressed={isCompared}
            >
              <CompareIcon />
              <span>{isCompared ? 'In Compare' : 'Compare'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
