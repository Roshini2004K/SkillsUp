import { Link } from 'react-router-dom';
import { TRUST_ACCREDITATIONS } from '../data/sections';

export default function TrustBar() {
  return (
    <section className="trust" aria-label="Platform highlights">
      <div className="wrap">
        <p>Programme delivery overview (Sample preview)</p>
        <ul>
          {TRUST_ACCREDITATIONS.map((name, idx) => (
            <li key={name}>
              {name}
              <Link to={idx === 0 ? '/universities' : idx === 2 ? '/fees' : '/degree'}>
                Details
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
