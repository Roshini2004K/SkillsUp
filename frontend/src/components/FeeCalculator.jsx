import { useId } from 'react';
import { CALCULATOR_CONFIG, computeMonthlyEmi, computeTotalPayable, formatINR } from '../data/fees';

export default function FeeCalculator({
  fee,
  tenure,
  onFeeChange,
  onTenureChange,
  config = CALCULATOR_CONFIG,
  onCtaClick,
}) {
  const sliderId = useId();
  const tenureGroupId = useId();
  const monthlyPayment = computeMonthlyEmi(fee, tenure);
  const totalPayable = computeTotalPayable(fee);
  const pct = ((fee - config.minFee) / (config.maxFee - config.minFee)) * 100;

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
            {formatINR(fee)}
          </output>
        </div>

        <input
          id={sliderId}
          type="range"
          min={config.minFee}
          max={config.maxFee}
          step={config.step}
          value={fee}
          onChange={(e) => onFeeChange(Number(e.target.value))}
          className="ls-range"
          style={{ '--range-pct': `${Math.max(0, Math.min(100, pct))}%` }}
          aria-valuetext={formatINR(fee)}
        />

        <div className="ls-range-bounds" aria-hidden="true">
          <span>{formatINR(config.minFee)}</span>
          <span>{formatINR(config.maxFee)}</span>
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
        <p className="ls-calc-monthly">{formatINR(monthlyPayment)}</p>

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
            <dd>{formatINR(totalPayable)}</dd>
          </div>
        </dl>
      </div>

      <a
        href={config.ctaHref}
        className="ls-btn ls-btn--gradient ls-btn--full"
        onClick={(e) => {
          if (onCtaClick) {
            e.preventDefault();
            onCtaClick();
          }
        }}
      >
        {config.ctaLabel}
      </a>
    </aside>
  );
}
