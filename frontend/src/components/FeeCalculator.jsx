import { useId, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { usePlatform } from '../context/PlatformContext';
import { formatCurrencyAmount } from '../services/countryCurrencyService';
import { coursesService, usePublishedCourses } from '../services/domainServices';
import { CALCULATOR_CONFIG, computeMonthlyEmi, computeTotalPayable } from '../data/fees';
import { getFeeListNotice } from '../data/fees.config';

export default function FeeCalculator({
  fee,
  tenure,
  onFeeChange,
  onTenureChange,
  config = CALCULATOR_CONFIG,
  onCtaClick,
}) {
  const { countryCode, currencyCode } = usePlatform();
  const { courses } = usePublishedCourses();
  const fmt = (val) => formatCurrencyAmount(val, countryCode);
  const sliderId = useId();
  const tenureGroupId = useId();

  const marketBounds = useMemo(() => {
    const step = currencyCode === 'INR' ? config.step || 5000 : currencyCode === 'AED' ? 500 : 100;
    const marketFees = (courses.length > 0 ? courses : [{ fee: 75000 }]).map(
      (p) => coursesService.getCoursePriceForCountry(p, countryCode).totalFee
    );
    const min = Math.floor(Math.min(...marketFees) / step) * step;
    const max = Math.ceil(Math.max(...marketFees) / step) * step;
    return { min, max, step };
  }, [courses, countryCode, currencyCode, config.step]);

  const minVal = Math.min(marketBounds.min, fee);
  const maxVal = Math.max(marketBounds.max, fee);
  const monthlyPayment = computeMonthlyEmi(fee, tenure);
  const totalPayable = computeTotalPayable(fee);
  const pct = maxVal === minVal ? 100 : ((fee - minVal) / (maxVal - minVal)) * 100;

  return (
    <aside className="ls-calc-card" aria-label={config.heading}>
      <div className="ls-calc-head">
        <p className="ls-calc-eyebrow">0% EMI Calculator</p>
        <h3 className="ls-calc-title">{config.heading}</h3>
        <p className="ls-calc-sub">{config.subheading}</p>
      </div>

      <div className="ls-calc-group">
        <div className="ls-calc-label-row">
          <label htmlFor={sliderId} className="ls-calc-label">
            Program fee
          </label>
          <output htmlFor={sliderId} className="ls-calc-fee-value">
            {fmt(fee)}
          </output>
        </div>

        <input
          id={sliderId}
          type="range"
          min={minVal}
          max={maxVal}
          step={marketBounds.step}
          value={fee}
          onChange={(e) => onFeeChange?.(Number(e.target.value))}
          className="ls-range"
          style={{ '--range-pct': `${Math.max(0, Math.min(100, pct))}%` }}
          aria-valuetext={fmt(fee)}
        />

        <div className="ls-range-bounds" aria-hidden="true">
          <span>{fmt(minVal)}</span>
          <span>{fmt(maxVal)}</span>
        </div>
      </div>

      <div className="ls-calc-group">
        <span id={tenureGroupId} className="ls-calc-label">
          Select tenure
        </span>
        <div className="ls-tenure-chips" role="group" aria-labelledby={tenureGroupId}>
          {config.tenures.map((months) => {
            const active = tenure === months;
            return (
              <button
                key={months}
                type="button"
                className={`ls-tenure-chip${active ? ' is-selected' : ''}`}
                aria-pressed={active}
                onClick={() => onTenureChange(months)}
              >
                {months} mo
              </button>
            );
          })}
        </div>
      </div>

      <div className="ls-calc-result" aria-live="polite">
        <p className="ls-calc-result-label">Estimated monthly payment</p>
        <p className="ls-calc-monthly">{fmt(monthlyPayment)}</p>

        <dl className="ls-calc-breakdown">
          <div className="ls-calc-row">
            <dt>Interest</dt>
            <dd>{config.interestLabel}</dd>
          </div>
          <div className="ls-calc-row">
            <dt>Tenure</dt>
            <dd>{tenure} months</dd>
          </div>
          <div className="ls-calc-row">
            <dt>Total payable</dt>
            <dd>{fmt(totalPayable)}</dd>
          </div>
        </dl>
        <p style={{ margin: '10px 0 0', fontSize: '12px', opacity: 0.85 }}>
          {getFeeListNotice(currencyCode)}
        </p>
      </div>

      {onCtaClick ? (
        <button
          type="button"
          className="ls-btn ls-btn--gradient ls-btn--full"
          onClick={onCtaClick}
        >
          {config.ctaLabel}
        </button>
      ) : (
        <Link to={config.ctaHref} className="ls-btn ls-btn--gradient ls-btn--full">
          {config.ctaLabel}
        </Link>
      )}
    </aside>
  );
}
