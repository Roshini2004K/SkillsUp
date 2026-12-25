import { useEffect, useRef } from 'react';
import slide2 from '../../assets/hero/slide-2.png';
import { HYBRID_SECTION } from '../../data/admissionsData';

function ModeIcon({ tone }) {
  const props = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.85',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  };

  if (tone === 'campus') {
    return (
      <svg {...props}>
        <path d="M4 20V8l8-4 8 4v12" />
        <path d="M2 20h20" />
        <path d="M9 20v-5h6v5" />
        <path d="M9 10h.01M15 10h.01" />
      </svg>
    );
  }

  return (
    <svg {...props}>
      <rect x="3" y="4.5" width="18" height="12" rx="2" />
      <path d="M8 20.5h8M12 16.5v4" />
    </svg>
  );
}

export default function OnlineHybridSection() {
  const videoRef = useRef(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (reducedMotion) {
      el.pause();
    }
  }, []);

  return (
    <section id="online-hybrid" className="sh-oh" aria-labelledby="sh-oh-title">
      <div className="sh-container">
        <div className="sh-oh__grid">
          <div className="sh-oh__media">
            <video
              ref={videoRef}
              src="/videos/flexible-learning.mp4"
              poster={slide2}
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              aria-label="Animated overview of flexible online learning"
            />
          </div>

          <div className="sh-oh__copy">
            <div className="sh-oh__head">
              <h2 id="sh-oh-title" className="sh-sec-title">
                A Flexible Way to <span className="sh-title-accent">Learn Online</span>
              </h2>
              <p className="sh-sec-lead">{HYBRID_SECTION.subtext}</p>
            </div>

            <div className="sh-oh__cards">
              {HYBRID_SECTION.cards.map((card) => {
                const isCampus = card.tone === 'campus';
                const toneClass = isCampus ? 'is-tone-coral' : 'is-tone-primary';

                return (
                  <article key={card.badge} className={`sh-oh__card ${toneClass}`}>
                    <span className="sh-oh__icon" aria-hidden="true">
                      <ModeIcon tone={card.tone} />
                    </span>

                    <div className="sh-oh__card-body">
                      <div className="sh-oh__card-top">
                        <span className="sh-oh__badge">{card.badge}</span>
                        <h3>{card.title}</h3>
                      </div>
                      <ul className="sh-oh__list">
                        {card.bullets.map((bullet) => (
                          <li key={bullet}>{bullet}</li>
                        ))}
                      </ul>
                    </div>
                  </article>
                );
              })}
            </div>

            <p className="sh-oh__note">{HYBRID_SECTION.mix.note}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
