import { Link } from 'react-router-dom';
import { PROGRAM_UNIVERSITIES } from '../../data/programs';

const PARTNER_META = {
  'Northbridge University': {
    id: 'northbridge',
    title: 'Northbridge',
    subtitle: 'University',
    styleVariant: 'serif-stack',
    tone: 'blue',
  },
  'Kensington College of Arts': {
    id: 'kensington',
    title: 'Kensington',
    subtitle: 'College of Arts',
    styleVariant: 'serif-caps',
    tone: 'maroon',
  },
  'Harlow Institute of Technology': {
    id: 'harlow',
    title: 'Harlow',
    subtitle: 'Institute of Technology',
    styleVariant: 'sans-caps',
    tone: 'black',
  },
  'Crestwood School of Business': {
    id: 'crestwood',
    title: 'Crestwood',
    subtitle: 'School of Business',
    styleVariant: 'serif-sub',
    tone: 'maroon',
  },
  'Aldenbrook University': {
    id: 'aldenbrook',
    title: 'Aldenbrook',
    subtitle: 'University',
    styleVariant: 'serif-stack',
    tone: 'blue',
  },
  'Meridian Institute of Management': {
    id: 'meridian',
    title: 'Meridian',
    subtitle: 'Institute of Management',
    styleVariant: 'serif-caps',
    tone: 'black',
  },
};

const PARTNER_ORDER = [
  'Northbridge University',
  'Kensington College of Arts',
  'Harlow Institute of Technology',
  'Crestwood School of Business',
  'Aldenbrook University',
  'Meridian Institute of Management',
];

const ORDERED_UNIVERSITIES = [
  ...PARTNER_ORDER,
  ...PROGRAM_UNIVERSITIES.filter((u) => !PARTNER_ORDER.includes(u)),
];

const PARTNERS = ORDERED_UNIVERSITIES.map((name) => {
  const meta = PARTNER_META[name] || {
    id: 'default',
    title: name,
    subtitle: '',
    styleVariant: 'serif-sub',
  };
  return {
    name,
    ...meta,
    href: PROGRAM_UNIVERSITIES.includes(name)
      ? `/courses?q=${encodeURIComponent(name)}`
      : '/universities',
  };
});

function PartnerMark({ id }) {
  switch (id) {
    case 'northbridge':
      return (
        <svg width="38" height="38" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          {/* Heraldic university shield with bridge arch & classical columns */}
          <path
            d="M8 6.5h24v13.5c0 8.2-5.4 13.8-12 16.5C13.4 33.8 8 28.2 8 20V6.5Z"
            fill="#153E75"
            fillOpacity="0.08"
            stroke="#153E75"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M11 9.5h18v10.2c0 6.2-4 10.7-9 13-5-2.3-9-6.8-9-13V9.5Z"
            stroke="#153E75"
            strokeWidth="1.1"
            strokeOpacity="0.45"
          />
          <path d="M13 15.5h14" stroke="#153E75" strokeWidth="1.6" strokeLinecap="round" />
          <path
            d="M14.5 15.5v7.5M20 15.5v5.5M25.5 15.5v7.5"
            stroke="#153E75"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M13 24.5c2.2-2.2 4.6-3.2 7-3.2s4.8 1 7 3.2"
            stroke="#153E75"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path d="M20 11.2l1.1 2.2-1.1 1.1-1.1-1.1 1.1-2.2Z" fill="#153E75" />
        </svg>
      );

    case 'kensington':
      return (
        <svg width="38" height="38" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          {/* Collegiate crest with open book & laurel crown */}
          <path
            d="M8.5 7.5h23v12.8c0 7.8-5.1 13.3-11.5 16-6.4-2.7-11.5-8.2-11.5-16V7.5Z"
            fill="#7B112C"
            fillOpacity="0.09"
            stroke="#7B112C"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M13.5 15.5c2.2-.8 4.4-.5 6.5.9 2.1-1.4 4.3-1.7 6.5-.9v8.8c-2.2-.8-4.4-.4-6.5 1-2.1-1.4-4.3-1.8-6.5-1v-8.8Z"
            fill="#7B112C"
            fillOpacity="0.14"
            stroke="#7B112C"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M20 16.4v8.9" stroke="#7B112C" strokeWidth="1.5" strokeLinecap="round" />
          <path
            d="M16 11.5l1.4-1.8L20 11.2l2.6-1.5 1.4 1.8"
            stroke="#7B112C"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="29.5" r="1.4" fill="#7B112C" />
        </svg>
      );

    case 'harlow':
      return (
        <svg width="38" height="38" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          {/* Precision institute crest: hexagonal seal with architectural H & compass */}
          <path
            d="M20 4.5 33 12v16L20 35.5 7 28V12l13-7.5Z"
            fill="#111318"
            fillOpacity="0.07"
            stroke="#111318"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M20 8.5 29.5 14v12L20 31.5 10.5 26V14L20 8.5Z"
            stroke="#111318"
            strokeWidth="1.1"
            strokeOpacity="0.4"
            strokeLinejoin="round"
          />
          <path
            d="M15.2 14.5v11M24.8 14.5v11M15.2 20h9.6"
            stroke="#111318"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <circle cx="20" cy="12.2" r="1.3" fill="#111318" />
          <path d="M16.5 27.5h7" stroke="#111318" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'crestwood':
      return (
        <svg width="38" height="38" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          {/* Executive business school crest: portico pediment & heraldic shield */}
          <path
            d="M9 7h22v13c0 7.6-4.8 13-11 15.8C13.8 33 9 27.6 9 20V7Z"
            fill="#6B1226"
            fillOpacity="0.08"
            stroke="#6B1226"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path d="M12.5 15.5 20 10.8l7.5 4.7h-15Z" fill="#6B1226" />
          <path
            d="M14.5 17.5v7.5M18.2 17.5v7.5M21.8 17.5v7.5M25.5 17.5v7.5"
            stroke="#6B1226"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path d="M13 26.8h14" stroke="#6B1226" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M16 30h8" stroke="#6B1226" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    case 'aldenbrook':
      return (
        <svg width="38" height="38" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          {/* Traditional university seal: double ring, clocktower & laurel */}
          <circle
            cx="20"
            cy="20"
            r="15"
            fill="#1E3A8A"
            fillOpacity="0.07"
            stroke="#1E3A8A"
            strokeWidth="1.9"
          />
          <circle
            cx="20"
            cy="20"
            r="11.8"
            stroke="#1E3A8A"
            strokeWidth="1"
            strokeOpacity="0.45"
            strokeDasharray="2 1.6"
          />
          <path d="M20 8.5v3" stroke="#1E3A8A" strokeWidth="1.7" strokeLinecap="round" />
          <path
            d="M16.8 16.2 20 11.2l3.2 5h-6.4Z"
            fill="#1E3A8A"
            fillOpacity="0.22"
            stroke="#1E3A8A"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect x="15.2" y="16.2" width="9.6" height="10.8" rx="0.8" stroke="#1E3A8A" strokeWidth="1.6" />
          <circle cx="20" cy="20" r="1.5" fill="#1E3A8A" />
          <path d="M13 27.5h14" stroke="#1E3A8A" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'meridian':
      return (
        <svg width="38" height="38" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          {/* Institutional circular seal with meridian globe & laurel arc */}
          <circle
            cx="20"
            cy="20"
            r="15"
            fill="#141418"
            fillOpacity="0.06"
            stroke="#141418"
            strokeWidth="1.9"
          />
          <circle cx="20" cy="20" r="9.2" stroke="#141418" strokeWidth="1.6" />
          <ellipse cx="20" cy="20" rx="4.4" ry="9.2" stroke="#141418" strokeWidth="1.3" />
          <path d="M11 20h18M12.5 15.8h15M12.5 24.2h15" stroke="#141418" strokeWidth="1.2" />
          <circle cx="20" cy="7.5" r="1.2" fill="#141418" />
        </svg>
      );

    default:
      return (
        <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <path
            d="M9 7h22v13c0 7.6-4.8 13-11 15.8C13.8 33 9 27.6 9 20V7Z"
            stroke="#153E75"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path d="M14 16v10M20 16v10M26 16v10M12 27.5h16" stroke="#153E75" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
}

export default function PartnerMarquee() {
  return (
    <section id="universities" className="sh-partners" aria-labelledby="sh-partners-label">
      <div className="sh-partners__layout">
        <div className="sh-partners__head">
          <h2 id="sh-partners-label" className="sh-partners__label">
            <span className="sh-partners__dot" aria-hidden="true" />
            <strong>Our University Partners</strong>
          </h2>
        </div>

        <div className="sh-marquee" role="region" aria-label="Partner universities">
        <div className="sh-marquee__row">
          <div className="sh-marquee__track">
            {[0, 1].map((copy) => (
              <ul
                key={copy}
                className="sh-marquee__group"
                aria-hidden={copy === 1 ? 'true' : undefined}
              >
                {PARTNERS.map((partner) => (
                  <li key={`${copy}-${partner.name}`}>
                    <Link
                      className={`sh-partner sh-partner--${partner.styleVariant} sh-partner--tone-${partner.tone || 'black'}`}
                      to={partner.href}
                      tabIndex={copy === 1 ? -1 : undefined}
                      aria-label={`${partner.name} — view programmes`}
                    >
                      <span className="sh-partner__mark" aria-hidden="true">
                        <PartnerMark id={partner.id} />
                      </span>
                      <span className="sh-partner__text">
                        <span className="sh-partner__title">{partner.title}</span>
                        {partner.subtitle && (
                          <span className="sh-partner__sub">{partner.subtitle}</span>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}
