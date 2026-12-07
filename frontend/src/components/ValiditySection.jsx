import { VALIDITY_ITEMS } from '../data/sections';
import Reveal from './Reveal';

export default function ValiditySection() {
  return (
    <section className="alt" id="about">
      <div className="wrap">
        <Reveal className="head">
          <div className="eyebrow">Degree validity</div>
          <h2>A degree you can prove anywhere</h2>
          <p className="sub">Employers and universities can verify every degree online.</p>
        </Reveal>

        <Reveal className="two">
          <div className="g" id="val">
            {VALIDITY_ITEMS.map((item) => (
              <div key={item.title} className="box">
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            ))}
          </div>

          <div className="cert">
            <small>SKILLSPATH UNIVERSITY</small>
            <h3>Master of Business Administration</h3>
            <p>
              This is to certify that <b>Sample Learner</b> has completed all requirements of the
              program.
            </p>
            <div className="seal">🎓</div>
            <p style={{ marginTop: 10 }}>Sample certificate · Verification ID SP-0000</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
