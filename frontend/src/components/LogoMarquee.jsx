function CompanyMark({ mark }) {
  const common = {
    viewBox: '0 0 32 32',
    fill: 'none',
    className: 'ls-partner-svg',
    'aria-hidden': 'true',
  };

  switch (mark) {
    case 'lumora':
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="11" stroke="currentColor" strokeWidth="2.4" />
          <path d="M16 7V25M7 16H25" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="16" cy="16" r="4" fill="currentColor" />
        </svg>
      );
    case 'kestrel':
      return (
        <svg {...common}>
          <path d="M6 23L16 7L26 23H19.5L16 17L12.5 23H6Z" fill="currentColor" />
          <circle cx="16" cy="23" r="2.3" fill="currentColor" />
        </svg>
      );
    case 'arcline':
      return (
        <svg {...common}>
          <path
            d="M6 22C8.5 11.5 14 8 26 8"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M11 24C13.5 16.5 18 14 26 14"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.65"
          />
        </svg>
      );
    case 'vantora':
      return (
        <svg {...common}>
          <path
            d="M7 9L16 24L25 9"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M12.5 9L16 15L19.5 9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'helixa':
      return (
        <svg {...common}>
          <path
            d="M10 7C10 13 22 13 22 19C22 22.5 19.5 25 16 25"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M22 7C22 13 10 13 10 19C10 22.5 12.5 25 16 25"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'brightpath':
      return (
        <svg {...common}>
          <rect x="6" y="18" width="5" height="8" rx="1.5" fill="currentColor" opacity="0.55" />
          <rect x="13.5" y="13" width="5" height="13" rx="1.5" fill="currentColor" opacity="0.8" />
          <rect x="21" y="7" width="5" height="19" rx="1.5" fill="currentColor" />
        </svg>
      );
    case 'novaris':
      return (
        <svg {...common}>
          <path
            d="M16 5L18.8 13.2L27 16L18.8 18.8L16 27L13.2 18.8L5 16L13.2 13.2L16 5Z"
            fill="currentColor"
          />
        </svg>
      );
    case 'quantabay':
    default:
      return (
        <svg {...common}>
          <rect x="7" y="7" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="2.4" />
          <path d="M17 17L25 25" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="16" cy="16" r="3.2" fill="currentColor" />
        </svg>
      );
  }
}

function MarqueeRow({ companies, direction = 'left', rowId }) {
  return (
    <div className="ls-marquee-viewport">
      <div className={`ls-marquee-track ls-marquee-track--${direction}`}>
        {[0, 1].map((dupIndex) => (
          <div
            key={`${rowId}-group-${dupIndex}`}
            className="ls-marquee-group"
            aria-hidden={dupIndex === 1 ? 'true' : undefined}
          >
            {companies.map((company) => (
              <div
                key={`${rowId}-${dupIndex}-${company.id}`}
                className="ls-logo-card"
                style={{ '--brand-accent': company.accent }}
              >
                <span className="ls-logo-mark">
                  <CompanyMark mark={company.mark} />
                </span>
                <span className="ls-logo-meta">
                  <strong className="ls-logo-name">{company.name}</strong>
                  <span className="ls-logo-sector">{company.sector}</span>
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function LogoMarquee({
  rowOne = [],
  rowTwo = [],
  caption = 'Sample hiring & industry partners (fictional companies)',
}) {
  return (
    <div className="ls-marquee-wrap" role="region" aria-label={caption}>
      <p className="ls-marquee-caption">{caption}</p>
      <div className="ls-marquee-stack">
        <MarqueeRow companies={rowOne} direction="left" rowId="row-1" />
        <MarqueeRow companies={rowTwo} direction="right" rowId="row-2" />
      </div>
    </div>
  );
}
