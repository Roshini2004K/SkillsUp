import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ArrowRight } from 'lucide-react';
import { AREAS_OF_INTEREST } from '../../data/learningCategories';
import { usePublishedCourses } from '../../services/domainServices';
import { FieldIcon } from '../programs/Icons';
import './LearningCategories.css';

function getCategoryCourseCount(category, courses) {
  const list = Array.isArray(courses) ? courses : [];
  const aliases = (category.fieldAliases || []).map((a) => a.toLowerCase());
  const matched = list.filter((course) => {
    const field = String(course.field || '').toLowerCase();
    const stream = String(course.academicStream || '').toLowerCase();
    return aliases.includes(field) || aliases.includes(stream);
  });
  return matched.length;
}

export default function LearningCategories() {
  const { courses } = usePublishedCourses();
  const [activeId, setActiveId] = useState(AREAS_OF_INTEREST[0].id);

  const activeIdx = Math.max(
    0,
    AREAS_OF_INTEREST.findIndex((c) => c.id === activeId)
  );
  const active = AREAS_OF_INTEREST[activeIdx] || AREAS_OF_INTEREST[0];

  const counts = useMemo(
    () => AREAS_OF_INTEREST.map((cat) => getCategoryCourseCount(cat, courses)),
    [courses]
  );

  const activeCount = counts[activeIdx] ?? 0;

  const handleTabKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const nextIdx = (idx + 1) % AREAS_OF_INTEREST.length;
      setActiveId(AREAS_OF_INTEREST[nextIdx].id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prevIdx = (idx - 1 + AREAS_OF_INTEREST.length) % AREAS_OF_INTEREST.length;
      setActiveId(AREAS_OF_INTEREST[prevIdx].id);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveId(AREAS_OF_INTEREST[0].id);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveId(AREAS_OF_INTEREST[AREAS_OF_INTEREST.length - 1].id);
    }
  };

  return (
    <section
      id="categories"
      className="sh-categories"
      aria-labelledby="sh-categories-title"
    >
      <div className="sh-container">
        <div className="sh-sec-head sh-sec-head--split">
          <div className="sh-sec-head__copy">
            <h2 id="sh-categories-title" className="sh-sec-title">
              Explore Your <span className="sh-title-accent">Areas of Interest</span>
            </h2>
            <p className="sh-sec-lead">
              Explore diverse courses across academic and professional fields. Find the right
              learning path to develop your skills and achieve your goals.
            </p>
          </div>

          <Link className="sh-categories__view-all" to="/courses">
            <span>View All Disciplines</span>
            <ArrowRight size={17} strokeWidth={2.1} aria-hidden="true" />
          </Link>
        </div>

        {/* Horizontal 7-Card Category Selector */}
        <div
          className="sh-categories__rail"
          role="tablist"
          aria-label="Areas of Interest"
        >
          {AREAS_OF_INTEREST.map((category, idx) => {
            const isActive = category.id === active.id;
            const count = counts[idx] ?? 0;
            const cardTheme = category.cardTheme || {};
            const cardStyle = {
              '--cat-accent': cardTheme.accent,
              '--cat-title': cardTheme.title,
              '--cat-border': cardTheme.border,
              '--cat-pill-bg': cardTheme.pillBg,
              '--cat-active-bg': cardTheme.activeBg,
            };
            return (
              <button
                key={category.id}
                type="button"
                role="tab"
                id={`sh-cat-tab-${category.id}`}
                aria-selected={isActive}
                aria-controls="sh-categories-panel"
                className={`sh-cat-card${isActive ? ' is-active' : ''}`}
                style={cardStyle}
                onClick={() => setActiveId(category.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
              >
                <div className="sh-cat-card__top">
                  <span className="sh-cat-card__icon" aria-hidden="true">
                    {category.iconImage ? (
                      <img
                        src={category.iconImage}
                        alt=""
                        className="sh-cat-card__icon-img"
                        loading="lazy"
                      />
                    ) : (
                      <FieldIcon name={category.icon} />
                    )}
                  </span>
                  <span className="sh-cat-card__arrow" aria-hidden="true">
                    <ArrowRight size={15} strokeWidth={2.1} />
                  </span>
                </div>

                <h3 className="sh-cat-card__title">{category.label}</h3>

                <span className="sh-cat-card__count">
                  {count} {count === 1 ? 'Programme' : 'Programmes'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Spotlight Banner */}
        <div
          id="sh-categories-panel"
          role="tabpanel"
          aria-labelledby={`sh-cat-tab-${active.id}`}
          className="sh-spotlight"
          style={{
            '--spot-bg': active.cardTheme?.bg,
            '--spot-border': active.cardTheme?.border,
            '--spot-accent': active.cardTheme?.accent,
            '--spot-accent-hover': active.cardTheme?.accentHover,
            '--spot-title': active.cardTheme?.title,
            '--spot-pill-bg': active.cardTheme?.pillBg,
          }}
        >
          <div key={`copy-${active.id}`} className="sh-spotlight__copy">
            <div className="sh-spotlight__meta">
              <span className="sh-spotlight__pill">{active.categoryLabel}</span>
              <span className="sh-spotlight__count-badge">
                {activeCount} {activeCount === 1 ? 'Available Programme' : 'Available Programmes'}
              </span>
            </div>

            <h3 className="sh-spotlight__title">{active.headline}</h3>
            <p className="sh-spotlight__desc">{active.description}</p>

            <ul className="sh-spotlight__highlights" aria-label={`${active.label} highlights`}>
              {active.highlights.map((item) => (
                <li key={item} className="sh-spotlight__highlight-item">
                  <span className="sh-spotlight__check" aria-hidden="true">
                    <Check size={14} strokeWidth={2.5} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="sh-spotlight__actions">
              <Link to={active.href} className="sh-spotlight__btn-primary">
                <span>Explore Courses</span>
                <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
              </Link>
              <Link to={active.curriculumHref} className="sh-spotlight__btn-secondary">
                View Curriculum
              </Link>
            </div>
          </div>

          <div key={`visual-${active.id}`} className="sh-spotlight__visual">
            <div className="sh-spotlight__image-frame">
              <img
                src={active.image}
                alt={active.imageAlt}
                className={`sh-spotlight__image${active.imageFit === 'contain' ? ' sh-spotlight__image--contain' : ''}`}
                loading="lazy"
                onError={(e) => {
                  if (active.fallbackImage && e.currentTarget.src !== active.fallbackImage) {
                    e.currentTarget.src = active.fallbackImage;
                  }
                }}
              />
              <div className="sh-spotlight__image-caption">
                <span className="sh-spotlight__caption-label">{active.label}</span>
                <span className="sh-spotlight__caption-sub">
                  {activeCount} {activeCount === 1 ? 'Programme' : 'Programmes'} Available
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
