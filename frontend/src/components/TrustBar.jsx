import { TRUST_ACCREDITATIONS } from '../data/sections';

export default function TrustBar() {
  return (
    <section className="trust" aria-label="Recognition">
      <div className="wrap">
        <p>Recognised and approved by</p>
        <ul>
          {TRUST_ACCREDITATIONS.map((name) => (
            <li key={name}>
              {name}
              <a href="#about">Verify</a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
