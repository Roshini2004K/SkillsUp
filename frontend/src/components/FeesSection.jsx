import { useEffect, useMemo, useRef, useState } from 'react';
import { EMI_TENURES, PROGRAMS } from '../data/programs';
import { getFee, getFeeListNotice } from '../data/fees.config';
import { usePlatform } from '../context/PlatformContext';
import { formatCurrencyAmount } from '../services/countryCurrencyService';
import { coursesService } from '../services/domainServices';
import { getDefaultCoursePriority, isMbaOrDiplomaCourse } from '../utils/programmeTaxonomy';
import Reveal from './Reveal';

export default function FeesSection() {
  const { countryCode, currencyCode } = usePlatform();
  const [fee, setFee] = useState(() => getFee(0, currencyCode));
  const [months, setMonths] = useState(24);
  const [bumping, setBumping] = useState(false);
  const bumpTimerRef = useRef(null);
  const isFirstRender = useRef(true);

  const bounds = useMemo(() => {
    const step = currencyCode === 'INR' ? 5000 : currencyCode === 'AED' ? 500 : 100;
    const all = PROGRAMS.map((p) => coursesService.getCoursePriceForCountry(p, countryCode).totalFee);
    return {
      min: Math.floor(Math.min(...all) / step) * step,
      max: Math.ceil(Math.max(...all) / step) * step,
      step,
    };
  }, [countryCode, currencyCode]);

  useEffect(() => {
    setFee(getFee(0, currencyCode));
  }, [currencyCode]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setBumping(true);
    clearTimeout(bumpTimerRef.current);
    bumpTimerRef.current = setTimeout(() => setBumping(false), 180);
    return () => clearTimeout(bumpTimerRef.current);
  }, [fee, months]);

  return (
    <section className="alt" id="fees">
      <div className="wrap">
        <Reveal className="head">
          <div className="eyebrow">Fees and financing</div>
          <h2>Clear fees. Flexible payments.</h2>
          <p className="sub">
            No hidden costs. Fees include learning material, live classes and placement support.
          </p>
        </Reveal>

        <Reveal className="two">
          <div>
            <div className="tbl">
              <table>
                <thead>
                  <tr>
                    <th>Program</th>
                    <th>Duration</th>
                    <th>Total fee</th>
                    <th>Per month</th>
                  </tr>
                </thead>
                <tbody id="ft">
                  {PROGRAMS.slice()
                    .sort((a, b) => getDefaultCoursePriority(a) - getDefaultCoursePriority(b) || a.id - b.id)
                    .slice(0, 8)
                    .map((p) => {
                    const pricing = coursesService.getCoursePriceForCountry(p, countryCode);
                    return (
                      <tr key={p.id}>
                        <td>{p.title}</td>
                        <td>{p.months} months</td>
                        <td>{formatCurrencyAmount(pricing.totalFee, countryCode)}</td>
                        <td>{formatCurrencyAmount(pricing.monthlyEmi, countryCode)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="note">
              {getFeeListNotice(currencyCode)} Scholarships of up to 15% for early applicants and
              women in leadership. Refunds follow our published refund policy.
            </p>
          </div>

          <div className="emi">
            <label htmlFor="fee">
              Program fee: <span id="feeV">{formatCurrencyAmount(fee, countryCode)}</span>
            </label>
            <input
              id="fee"
              type="range"
              min={bounds.min}
              max={bounds.max}
              step={bounds.step}
              value={fee}
              onChange={(e) => setFee(Number(e.target.value))}
            />

            <label id="tl">Choose a tenure</label>
            <div className="ten" id="ten" role="group" aria-labelledby="tl">
              {EMI_TENURES.map((m) => (
                <button
                  key={m}
                  type="button"
                  className="tab"
                  aria-pressed={months === m}
                  onClick={() => setMonths(m)}
                >
                  {m} months
                </button>
              ))}
            </div>

            <div style={{ opacity: 0.8 }}>Estimated monthly payment</div>
            <div className={`big${bumping ? ' bump' : ''}`} id="mo">
              {formatCurrencyAmount(fee / months, countryCode)}
            </div>

            <dl>
              <dt>Interest</dt>
              <dd>0%</dd>
              <dt>Tenure</dt>
              <dd id="tn">{months} months</dd>
              <dt>Total payable</dt>
              <dd id="tt">{formatCurrencyAmount(fee, countryCode)}</dd>
            </dl>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
