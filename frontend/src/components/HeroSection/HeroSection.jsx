import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HERO_SLIDES } from '../../data/heroSlides';
import { PROGRAMS, PROGRAM_UNIVERSITIES } from '../../data/programs';
import { usePublishedCourses } from '../../services/domainServices';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import PartnerMarquee from '../home/PartnerMarquee';
import slide4Students from '../../assets/hero/slide-4.jpg';
import './HeroSection.css';

const SLIDE_DURATION_MS = 4500;

const ACCREDITATION_LOGOS = Object.entries(
  import.meta.glob('../../assets/accreditation/*.png', { eager: true, import: 'default' })
)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, src]) => src);

const FALLBACK_ACCREDITATION_BADGES = ['UGC', 'AIC', 'WES', 'NAAC'];

function HeadsetIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 13a8 8 0 0 1 16 0v3a2.5 2.5 0 0 1-2.5 2.5H16"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="2.5" y="12.5" width="4" height="6" rx="1.6" stroke="currentColor" strokeWidth="1.9" />
      <rect x="17.5" y="12.5" width="4" height="6" rx="1.6" stroke="currentColor" strokeWidth="1.9" />
      <path d="M7 20.5c1.4 1 3.2 1.5 5 1.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

function BroadcastIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="2" fill="currentColor" />
      <path d="M16.24 7.76a6 6 0 0 1 0 8.49" />
      <path d="M7.76 16.24a6 6 0 0 1 0-8.49" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
      <path d="M4.93 19.07a10 10 0 0 1 0-14.14" />
    </svg>
  );
}

function GraduationCapIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
      <path d="M6 12v5c3 3 9 3 12 0v-5" />
    </svg>
  );
}

function BookStatIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </svg>
  );
}

function BuildingStatIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 21h18M5 21V7l7-4 7 4v14M9 10h1M14 10h1M9 14h1M14 14h1" />
    </svg>
  );
}

function LearnersStatIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function ChevronLeftIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 18l6-6-6-6" />
    </svg>
  );
}

function UniversityPartnerIcon({ index }) {
  const icons = [
    (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 10.5 12 5l9 5.5" />
        <path d="M5.5 10.5V19M9.8 10.5V19M14.2 10.5V19M18.5 10.5V19M3.5 20h17" />
      </svg>
    ),
    (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 9.5L12 5l9 4.5-9 4.5-9-4.5Z" />
        <path d="M6.5 11.5V16c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-4.5" />
      </svg>
    ),
    (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 20V7.5L10 4v16" />
        <path d="M10 9h10v11" />
        <path d="M3 20h18" />
      </svg>
    ),
    (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="2.5" />
        <circle cx="5" cy="7" r="1.8" />
        <circle cx="19" cy="7" r="1.8" />
        <circle cx="5" cy="17" r="1.8" />
        <circle cx="19" cy="17" r="1.8" />
        <path d="M6.6 8.2 9.9 10.7M17.4 8.2l-3.3 2.5M6.6 15.8l3.3-2.5M17.4 15.8l-3.3-2.5" />
      </svg>
    ),
  ];
  return icons[index % icons.length];
}

export default function HeroSection() {
  const prefersReducedMotion = useReducedMotion();
  const { courses, metadata } = usePublishedCourses();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion || paused || HERO_SLIDES.length <= 1) return undefined;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(id);
  }, [prefersReducedMotion, paused]);

  const activeSlide = HERO_SLIDES[activeIndex] || HERO_SLIDES[0];
  const programmesCount = courses?.length || PROGRAMS.length;
  const universities = metadata?.universities?.length ? metadata.universities : PROGRAM_UNIVERSITIES;
  const universitiesCount = universities.length;

  const goPrevSlide = () => {
    setActiveIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const goNextSlide = () => {
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const handleFindProgrammeClick = (e) => {
    const target = document.getElementById('programs');
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  return (
    <section
      className="hs-hero"
      aria-labelledby="hs-hero-title"
      style={{ '--img': `url(${slide4Students})` }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="hs-ripples" aria-hidden="true">
        <span className="hs-ripple hs-ripple--right" />
        <span className="hs-ripple hs-ripple--right hs-ripple--right-2" />
        <span className="hs-ripple hs-ripple--right hs-ripple--right-3" />
        <span className="hs-ripple hs-ripple--left" />
        <span className="hs-ripple hs-ripple--left hs-ripple--left-2" />
      </div>

      <div className="hs-container">
        <div className="hs-copy">
          <div className="hs-badge">
            <span className="hs-badge-dot" aria-hidden="true" />
            <span>Programmes Across Multiple Disciplines · 100% Online</span>
          </div>

          <h1 id="hs-hero-title" key={`title-${activeIndex}`} className="hs-title hs-copy-animate">
            <span className="hs-title-line">
              {String(activeSlide.title || '').split('&').map((part, idx, arr) => (
                <span key={idx}>
                  {part}
                  {idx < arr.length - 1 && <span className="hs-title-amp">&amp;</span>}
                </span>
              ))}
            </span>
            <span className="hs-title-gradient">{activeSlide.highlight}</span>
          </h1>

          <p key={`desc-${activeIndex}`} className="hs-desc hs-copy-animate">
            {activeSlide.description}
          </p>

          <div className="hs-actions">
            <Link to={activeSlide.primaryCta?.href || '/courses'} className="hs-btn-primary">
              <span>{activeSlide.primaryCta?.label || 'Explore Programmes'} →</span>
            </Link>
            <a
              href={activeSlide.secondaryCta?.href || '#programs'}
              className="hs-btn-secondary"
              onClick={handleFindProgrammeClick}
            >
              <HeadsetIcon />
              <span>{activeSlide.secondaryCta?.label || 'Find Your Programme'}</span>
            </a>
            <div className="hs-carousel-controls" aria-label="Hero slide controls">
              <button
                type="button"
                className="hs-arrow-btn"
                aria-label="Previous hero slide"
                onClick={goPrevSlide}
              >
                <ChevronLeftIcon />
              </button>
              <span className="hs-slide-counter" aria-live="polite">
                {activeIndex + 1} / {HERO_SLIDES.length}
              </span>
              <button
                type="button"
                className="hs-arrow-btn"
                aria-label="Next hero slide"
                onClick={goNextSlide}
              >
                <ChevronRightIcon />
              </button>
            </div>
          </div>

          <div className="hs-stats-card" aria-label="Platform highlights">
            <div className="hs-stat-item">
              <span className="hs-stat-icon hs-stat-icon--violet" aria-hidden="true">
                <BookStatIcon />
              </span>
              <div>
                <div className="hs-stat-value">{programmesCount}</div>
                <div className="hs-stat-label">Programmes</div>
              </div>
            </div>

            <div className="hs-stat-item">
              <span className="hs-stat-icon hs-stat-icon--amber" aria-hidden="true">
                <BuildingStatIcon />
              </span>
              <div>
                <div className="hs-stat-value">{universitiesCount}</div>
                <div className="hs-stat-label">University partners</div>
              </div>
            </div>

            <div className="hs-stat-item">
              <span className="hs-stat-icon hs-stat-icon--sky" aria-hidden="true">
                <LearnersStatIcon />
              </span>
              <div>
                <div className="hs-stat-value">100% Online</div>
                <div className="hs-stat-label">Global learner access</div>
              </div>
            </div>
          </div>
        </div>

        <div className="hs-visual">
          <div className="hs-photo-stage">
            <div className="hs-outline-ring hs-outline-ring--solid" aria-hidden="true" />
            <div className="hs-outline-ring hs-outline-ring--dashed" aria-hidden="true" />

            <div className="hs-photo-box">
              <img
                key={activeIndex}
                src={activeSlide.image}
                alt={activeSlide.alt}
                className="hs-photo-img"
                style={{ objectPosition: activeSlide.objectPosition || '50% 25%' }}
                loading="eager"
              />
            </div>

            <div className="hs-float-card hs-float-card--top">
              <div className="hs-float-head">
                <span className="hs-float-ic hs-float-ic--orange" aria-hidden="true">
                  <BroadcastIcon />
                </span>
                <div>
                  <div className="hs-float-title">Live Weekend Cohort</div>
                  <div className="hs-float-sub">Interactive Q&amp;A</div>
                </div>
              </div>
              <div className="hs-avatars-row">
                <div className="hs-avatars" aria-hidden="true">
                  <img className="hs-avatar-crop" src="/images/avatars/student-1.jpg" alt="" />
                  <img className="hs-avatar-crop" src="/images/avatars/student-2.jpg" alt="" />
                  <img className="hs-avatar-crop" src="/images/avatars/student-3.jpg" alt="" />
                  <span className="hs-avatar-more">+9</span>
                </div>
                <span className="hs-avatars-label">Students attendees</span>
              </div>
            </div>

            <div className="hs-float-card hs-float-card--bottom">
              <div className="hs-float-head">
                <span className="hs-float-ic hs-float-ic--blue" aria-hidden="true">
                  <GraduationCapIcon />
                </span>
                <div>
                  <div className="hs-float-title">{programmesCount} Accredited Programmes</div>
                  <div className="hs-float-sub">University Partner Network</div>
                </div>
              </div>
              <div className="hs-badges-row" aria-label="Partner university badges">
                {ACCREDITATION_LOGOS.length > 0
                  ? ACCREDITATION_LOGOS.slice(0, 4).map((src, idx) => (
                      <span key={idx} className="hs-accred-badge" title={universities[idx] || `Partner ${idx + 1}`}>
                        <img src={src} alt={universities[idx] || `Partner accreditation ${idx + 1}`} />
                      </span>
                    ))
                  : universities.slice(0, 4).map((uniName, idx) => (
                      <span
                        key={uniName}
                        className={`hs-accred-badge hs-accred-badge--${idx % 4}`}
                        title={uniName}
                        aria-label={uniName}
                      >
                        <UniversityPartnerIcon index={idx} />
                      </span>
                    ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <PartnerMarquee />
    </section>
  );
}
