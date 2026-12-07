import { useEffect, useRef, useState } from 'react';
import { EMI_TENURES, PROGRAMS, formatINR } from '../data/programs';
import Reveal from './Reveal';

export default function FeesSection() {
  const [fee, setFee] = useState(180000);
  const [months, setMonths] = useState(24);
  const [bumping, setBumping] = useState(false);
  const bumpTimerRef = useRef(null);
  const isFirstRender = useRef(true);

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
                  {PROGRAMS.slice(0, 8).map((p) => (
                    <tr key={p.id}>
                      <td>{p.title}</td>
                      <td>{p.months} months</td>
                      <td>{formatINR(p.fee)}</td>
                      <td>{formatINR(p.fee / p.months)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="note">
              Scholarships of up to 15% for early applicants and women in leadership. Refunds follow
              our published refund policy. Sample fees only.
            </p>
          </div>

          <div className="emi">
            <label htmlFor="fee">
              Program fee: <span id="feeV">{formatINR(fee)}</span>
            </label>
            <input
              id="fee"
              type="range"
              min={90000}
              max={220000}
              step={5000}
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
              {formatINR(fee / months)}
            </div>

            <dl>
              <dt>Interest</dt>
              <dd>0%</dd>
              <dt>Tenure</dt>
              <dd id="tn">{months} months</dd>
              <dt>Total payable</dt>
              <dd id="tt">{formatINR(fee)}</dd>
            </dl>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
