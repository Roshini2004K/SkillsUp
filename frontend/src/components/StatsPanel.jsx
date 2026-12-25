import { useCountUp } from '../hooks/useCountUp';
import { useReveal } from '../hooks/useReveal';

const CARD_THEMES = ['indigo', 'cyan', 'violet', 'amber'];

function CommunityCardIcon({ id }) {
  switch (id) {
    case 'portal-support':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="14" rx="2.5" />
          <path d="M3 8.5h18" />
          <circle cx="16.5" cy="14" r="2.2" />
          <path d="M7 12h4M7 15h3" />
        </svg>
      );
    case 'readiness-guidance':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 4h6l1 2h3a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 5 6h3l1-2Z" />
          <path d="M8 11l1.5 1.5L12.5 9.5M8 15.5h3.5" />
          <circle cx="16.5" cy="15.5" r="2.5" />
        </svg>
      );
    case 'direct-help':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 13v-1a8 8 0 0 1 16 0v1" />
          <rect x="3" y="12.5" width="3.5" height="5" rx="1.5" />
          <rect x="17.5" y="12.5" width="3.5" height="5" rx="1.5" />
          <path d="M19 17.5v1a2.5 2.5 0 0 1-2.5 2.5H13" />
          <path d="M10.5 10.5a1.7 1.7 0 0 1 3.2.8c0 1.1-1.7 1.4-1.7 2.4" />
          <circle cx="12" cy="16.2" r="0.6" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'community-roadmap':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3.5" y="5" width="14" height="13" rx="2" />
          <path d="M7.5 3.5v3M13.5 3.5v3M3.5 9.5h14" />
          <circle cx="18" cy="14" r="1.5" />
          <circle cx="20" cy="18.5" r="1.5" />
          <circle cx="14.5" cy="18.5" r="1.5" />
          <path d="M16.8 15.2l-1.5 2.1M18.6 15.4l.9 1.7" />
        </svg>
      );
  }
}

function StatCell({ stat, variant = 'default', index = 0 }) {
  const isNumeric = typeof stat.target === 'number' && Number.isFinite(stat.target);
  const { ref, formatted } = useCountUp(isNumeric ? stat.target : 0, {
    duration: 1500,
    decimals: stat.decimals ?? 0,
  });

  const finalDisplay = isNumeric
    ? stat.decimals > 0
      ? `${stat.target.toFixed(stat.decimals)}${stat.suffix || ''}`
      : `${stat.target.toLocaleString('en-US')}${stat.suffix || ''}`
    : String(stat.displayValue || stat.label || '');

  if (variant === 'stitch') {
    const theme = CARD_THEMES[index % CARD_THEMES.length];
    const isPlanned = stat.id === 'community-roadmap';

    return (
      <article ref={ref} className={`sh-stat-cell sh-stat-cell--${theme}`}>
        <div className={`sh-stat-icon sh-stat-icon--${theme}`}>
          <CommunityCardIcon id={stat.id} />
        </div>

        <h3 className="sh-stat-value">{finalDisplay}</h3>
        <p className="sh-stat-label">{stat.label}</p>
        {stat.note && <p className="sh-stat-note">{stat.note}</p>}

        <div className="sh-stat-badges">
          {isPlanned ? (
            <>
              <span className="sh-stat-badge sh-stat-badge--coming">Coming Soon</span>
              <span className="sh-stat-badge sh-stat-badge--roadmap">Roadmap</span>
            </>
          ) : (
            <span className="sh-stat-badge sh-stat-badge--active">
              <span className="sh-stat-badge__dot" aria-hidden="true" />
              Active
            </span>
          )}
        </div>
      </article>
    );
  }

  return (
    <div ref={ref} className="ls-stat-cell">
      <div className="ls-stat-value" aria-label={`${finalDisplay} ${stat.label}`}>
        <span aria-hidden="true">
          {isNumeric ? (
            <>
              {formatted}
              {stat.suffix}
            </>
          ) : (
            finalDisplay
          )}
        </span>
      </div>
      <p className="ls-stat-label">{stat.label}</p>
      {stat.note && <p className="ls-stat-note">{stat.note}</p>}
      <span className="ls-stat-underline" aria-hidden="true" />
    </div>
  );
}

export default function StatsPanel({ stats = [], variant = 'default' }) {
  const [panelRef, isVisible] = useReveal({ threshold: 0.2 });

  if (variant === 'stitch') {
    return (
      <div
        ref={panelRef}
        className={`sh-stats-grid${isVisible ? ' is-visible' : ''}`}
        role="list"
        aria-label="Program highlights"
      >
        {stats.map((stat, index) => (
          <div key={stat.id} role="listitem" className="sh-stats-slot">
            <StatCell stat={stat} variant="stitch" index={index} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      ref={panelRef}
      className={`ls-stats-panel${isVisible ? ' is-visible' : ''}`}
      role="list"
      aria-label="Program highlights"
    >
      {stats.map((stat, index) => (
        <div key={stat.id} role="listitem" className="ls-stats-slot">
          <StatCell stat={stat} variant={variant} index={index} />
        </div>
      ))}
    </div>
  );
}
