import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TRENDING_COURSES } from '../../data/trendingCourses';
import { getFeeListNotice } from '../../data/fees.config';
import { usePlatform } from '../../context/PlatformContext';
import { useCourseActions } from '../../hooks/useCourseActions';
import { coursesService, usePublishedCourses } from '../../services/domainServices';
import { formatCurrencyAmount } from '../../services/countryCurrencyService';
import { navigateFromCardClick } from '../../utils/cardNavigation';
import { getDefaultCoursePriority, isMbaOrDiplomaCourse } from '../../utils/programmeTaxonomy';
import { CompareIcon, HeartIcon } from '../programs/Icons';
import './InDemandCourses.css';

const FILTER_TABS = [
  { id: 'all', label: 'All Programmes' },
  { id: 'ai', label: 'AI & Data' },
  { id: 'tech', label: 'Software & Cloud' },
  { id: 'biz', label: 'Business & Leadership' },
  { id: 'mkt', label: 'Finance & Marketing' },
];

const VISUAL_PRESETS = [
  { icon: 'chip', accent: '#ff8a3d' },
  { icon: 'cloud', accent: '#5b9bff' },
  { icon: 'target', accent: '#2dd4bf' },
  { icon: 'bars', accent: '#c27bff' },
  { icon: 'layers', accent: '#9a8bff' },
  { icon: 'shield', accent: '#ff5c7a' },
  { icon: 'bitcoin', accent: '#ffc247' },
];

function classifyProgram(program, index) {
  const haystack = `${program.field || ''} ${program.title || ''} ${program.slug || ''}`.toLowerCase();

  if (haystack.includes('cyber') || haystack.includes('security')) {
    return { categories: ['tech'], icon: 'shield', accent: '#ff5c7a' };
  }
  if (haystack.includes('ai') || haystack.includes('artificial') || haystack.includes('machine learning')) {
    return { categories: ['ai'], icon: 'chip', accent: '#ff8a3d' };
  }
  if (haystack.includes('data') || haystack.includes('analytics')) {
    return { categories: ['ai', 'mkt'], icon: 'bars', accent: '#c27bff' };
  }
  if (haystack.includes('cloud') || haystack.includes('devops')) {
    return { categories: ['tech'], icon: 'cloud', accent: '#5b9bff' };
  }
  if (haystack.includes('software') || haystack.includes('computer science') || haystack.includes('technology')) {
    return { categories: ['tech'], icon: 'layers', accent: '#9a8bff' };
  }
  if (haystack.includes('finance') || haystack.includes('fintech') || haystack.includes('blockchain')) {
    return { categories: ['mkt', 'biz'], icon: 'bitcoin', accent: '#ffc247' };
  }
  if (haystack.includes('marketing')) {
    return { categories: ['mkt'], icon: 'bars', accent: '#ff5c7a' };
  }
  if (haystack.includes('management') || haystack.includes('mba') || haystack.includes('leadership')) {
    return { categories: ['biz'], icon: 'target', accent: '#2dd4bf' };
  }

  const preset = VISUAL_PRESETS[index % VISUAL_PRESETS.length];
  return { categories: ['biz'], icon: preset.icon, accent: preset.accent };
}

function IsometricObject({ icon }) {
  switch (icon) {
    case 'chip':
      return (
        <svg className="dm-iso-svg" viewBox="0 0 120 110" aria-hidden="true">
          <g fill="var(--dm-dark)">
            <polygon points="33,62 25,67 28,69 36,64" />
            <polygon points="41,67 33,72 36,74 44,69" />
            <polygon points="49,72 41,77 44,79 52,74" />
            <polygon points="87,62 95,67 92,69 84,64" />
            <polygon points="79,67 87,72 84,74 76,69" />
            <polygon points="71,72 79,77 76,79 68,74" />
          </g>
          <polygon points="24,48 60,68 60,80 24,60" fill="var(--dm-mid)" />
          <polygon points="60,68 96,48 96,60 60,80" fill="var(--dm-dark)" />
          <polygon points="60,28 96,48 60,68 24,48" fill="var(--dm-top)" />
          <polygon points="42,46 60,56 60,61 42,51" fill="var(--dm-mid)" />
          <polygon points="60,56 78,46 78,51 60,61" fill="var(--dm-dark)" />
          <polygon points="60,36 78,46 60,56 42,46" fill="var(--dm-highlight)" />
          <g stroke="var(--dm-stroke)" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.85">
            <polyline points="60,36 60,31" />
            <polyline points="42,46 33,46" />
            <polyline points="78,46 87,46" />
            <polyline points="51,51 44,55" />
            <polyline points="69,51 76,55" />
          </g>
          <circle cx="60" cy="46" r="3" fill="#ffffff" opacity="0.92" />
        </svg>
      );

    case 'cloud':
      return (
        <svg className="dm-iso-svg" viewBox="0 0 120 110" aria-hidden="true">
          <path
            d="M36,74 L86,74 C94,74 100,68 100,60 C100,53 95,47 88,46 C86,35 76,28 64,28 C53,28 44,34 41,43 C31,44 24,51 24,60 C24,68 29,74 36,74 Z"
            transform="translate(4, 7)"
            fill="var(--dm-dark)"
          />
          <path
            d="M36,74 L86,74 C94,74 100,68 100,60 C100,53 95,47 88,46 C86,35 76,28 64,28 C53,28 44,34 41,43 C31,44 24,51 24,60 C24,68 29,74 36,74 Z"
            transform="translate(2, 3.5)"
            fill="var(--dm-mid)"
          />
          <path
            d="M36,74 L86,74 C94,74 100,68 100,60 C100,53 95,47 88,46 C86,35 76,28 64,28 C53,28 44,34 41,43 C31,44 24,51 24,60 C24,68 29,74 36,74 Z"
            fill="var(--dm-top)"
          />
          <path
            d="M47,42 C50,35 57,32 64,32 C72,32 79,36 82,43"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.55"
          />
          <g fill="var(--dm-mid)" stroke="var(--dm-stroke)" strokeWidth="1" opacity="0.9">
            <rect x="44" y="84" width="8" height="4" rx="2" />
            <rect x="57" y="84" width="8" height="4" rx="2" />
            <rect x="70" y="84" width="8" height="4" rx="2" />
          </g>
        </svg>
      );

    case 'layers':
      return (
        <svg className="dm-iso-svg" viewBox="0 0 120 110" aria-hidden="true">
          <polygon points="24,67 60,86 60,92 24,73" fill="var(--dm-mid)" />
          <polygon points="60,86 96,67 96,73 60,92" fill="var(--dm-dark)" />
          <polygon points="60,48 96,67 60,86 24,67" fill="var(--dm-dark)" opacity="0.9" />
          <polygon points="24,54 60,73 60,79 24,60" fill="var(--dm-mid)" />
          <polygon points="60,73 96,54 96,60 60,79" fill="var(--dm-dark)" />
          <polygon points="60,35 96,54 60,73 24,54" fill="var(--dm-mid)" />
          <polygon points="24,41 60,60 60,66 24,47" fill="var(--dm-mid)" />
          <polygon points="60,60 96,41 96,47 60,66" fill="var(--dm-dark)" />
          <polygon points="60,22 96,41 60,60 24,41" fill="var(--dm-top)" />
          <text
            x="60"
            y="45"
            textAnchor="middle"
            fill="#0b0a1e"
            fontSize="14"
            fontWeight="800"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            &lt;/&gt;
          </text>
        </svg>
      );

    case 'shield':
      return (
        <svg className="dm-iso-svg" viewBox="0 0 120 110" aria-hidden="true">
          <path
            d="M60,20 L92,32 L92,55 C92,74 78,87 60,95 C42,87 28,74 28,55 L28,32 Z"
            transform="translate(4, 4)"
            fill="var(--dm-dark)"
          />
          <path d="M60,20 L60,95 C42,87 28,74 28,55 L28,32 Z" fill="var(--dm-mid)" />
          <path d="M60,20 L92,32 L92,55 C92,74 78,87 60,95 Z" fill="var(--dm-dark)" />
          <path
            d="M60,25 L86,35 L86,54 C86,70 74,81 60,88 C46,81 34,70 34,54 L34,35 Z"
            fill="var(--dm-top)"
            opacity="0.92"
          />
          <path
            d="M52,51 L52,44 C52,39.5 55.5,36 60,36 C64.5,36 68,39.5 68,44 L68,51"
            fill="none"
            stroke="#0b0a1e"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <rect x="48" y="50" width="24" height="19" rx="4" fill="#0b0a1e" />
          <circle cx="60" cy="58" r="2.6" fill="var(--dm-top)" />
          <rect x="58.7" y="59" width="2.6" height="5" rx="1" fill="var(--dm-top)" />
        </svg>
      );

    case 'bars':
      return (
        <svg className="dm-iso-svg" viewBox="0 0 120 110" aria-hidden="true">
          <polygon points="18,72 60,93 60,98 18,77" fill="var(--dm-mid)" />
          <polygon points="60,93 102,72 102,77 60,98" fill="var(--dm-dark)" />
          <polygon points="60,51 102,72 60,93 18,72" fill="var(--dm-deep)" />
          <polygon points="28,60 39,66 39,78 28,72" fill="var(--dm-mid)" />
          <polygon points="39,66 50,60 50,72 39,78" fill="var(--dm-dark)" />
          <polygon points="39,54 50,60 39,66 28,60" fill="var(--dm-top)" />
          <polygon points="49,47 60,53 60,79 49,73" fill="var(--dm-mid)" />
          <polygon points="60,53 71,47 71,73 60,79" fill="var(--dm-dark)" />
          <polygon points="60,41 71,47 60,53 49,47" fill="var(--dm-top)" />
          <polygon points="70,32 81,38 81,78 70,72" fill="var(--dm-mid)" />
          <polygon points="81,38 92,32 92,72 81,78" fill="var(--dm-dark)" />
          <polygon points="81,26 92,32 81,38 70,32" fill="var(--dm-top)" />
        </svg>
      );

    case 'target':
      return (
        <svg className="dm-iso-svg" viewBox="0 0 120 110" aria-hidden="true">
          <path d="M22,66 A38,21 0 0,0 98,66 L98,74 A38,21 0 0,1 22,74 Z" fill="var(--dm-dark)" />
          <ellipse cx="60" cy="66" rx="38" ry="21" fill="var(--dm-top)" />
          <ellipse cx="60" cy="66" rx="28" ry="15" fill="#14102b" />
          <ellipse cx="60" cy="66" rx="19" ry="10" fill="var(--dm-mid)" />
          <ellipse cx="60" cy="66" rx="9" ry="5" fill="#ffffff" />
          <line x1="60" y1="65" x2="60" y2="20" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
          <polygon points="61,21 91,30 61,40" fill="var(--dm-mid)" />
          <polygon points="61,21 91,30 61,31" fill="var(--dm-top)" />
        </svg>
      );

    case 'bitcoin':
      return (
        <svg className="dm-iso-svg" viewBox="0 0 120 110" aria-hidden="true">
          <path d="M24,54 A36,24 0 0,0 96,54 L96,65 A36,24 0 0,1 24,65 Z" fill="var(--dm-dark)" />
          <path d="M24,54 A36,24 0 0,0 60,78 L60,89 A36,24 0 0,1 24,65 Z" fill="var(--dm-mid)" />
          <ellipse cx="60" cy="54" rx="36" ry="24" fill="var(--dm-top)" />
          <ellipse
            cx="60"
            cy="54"
            rx="28"
            ry="18.5"
            fill="none"
            stroke="var(--dm-dark)"
            strokeWidth="2"
            opacity="0.55"
          />
          <text
            x="60"
            y="61"
            textAnchor="middle"
            fill="#0b0a1e"
            fontSize="24"
            fontWeight="800"
            fontFamily="Plus Jakarta Sans, Inter, sans-serif"
          >
            &#8383;
          </text>
        </svg>
      );

    default:
      return null;
  }
}

function CourseCard({
  course,
  index,
  isActive,
  onActivate,
  saved,
  compared,
  onToggleWishlist,
  onToggleCompare,
  onCardClick,
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [spot, setSpot] = useState({ x: '50%', y: '50%' });

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const ry = (px - 0.5) * 18;
    const rx = (0.5 - py) * 16;

    setTilt({ rx, ry });
    setSpot({
      x: `${Math.round(px * 100)}%`,
      y: `${Math.round(py * 100)}%`,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <article
      className={`dm-card${isActive ? ' dm-card--active' : ''}`}
      tabIndex={0}
      style={{
        '--a': course.accent,
        '--x': spot.x,
        '--y': spot.y,
        '--rx': `${tilt.rx.toFixed(2)}deg`,
        '--ry': `${tilt.ry.toFixed(2)}deg`,
        '--delay': `${index * 65}ms`,
      }}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => onActivate(course.program.id)}
      onMouseLeave={handleMouseLeave}
      onFocus={() => onActivate(course.program.id)}
      onClick={onCardClick}
    >
      <div className="dm-card-spotlight" aria-hidden="true" />
      <div className="dm-card-shine" aria-hidden="true" />

      <div className="dm-stage">
        <span className="dm-card-tag">{course.program.tag || 'Trending'}</span>

        <div className="dm-card-utils">
          <button
            type="button"
            className={`dm-util-btn${saved ? ' is-active' : ''}`}
            aria-pressed={saved}
            aria-label={
              saved
                ? `Remove ${course.program.title} from saved courses`
                : `Save ${course.program.title}`
            }
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(course.program.slug);
            }}
          >
            <HeartIcon filled={saved} />
          </button>
          <button
            type="button"
            className={`dm-util-btn${compared ? ' is-active' : ''}`}
            aria-pressed={compared}
            aria-label={
              compared
                ? `Remove ${course.program.title} from comparison`
                : `Add ${course.program.title} to comparison`
            }
            onClick={(e) => {
              e.stopPropagation();
              onToggleCompare(course.program.id);
            }}
          >
            <CompareIcon />
          </button>
        </div>

        <div className="dm-stage-inner">
          <div className="dm-halo" aria-hidden="true" />

          <div className="dm-sparkles" aria-hidden="true">
            <span className="dm-sparkle dm-sparkle--1" />
            <span className="dm-sparkle dm-sparkle--2" />
            <span className="dm-sparkle dm-sparkle--3" />
            <span className="dm-sparkle dm-sparkle--4" />
          </div>

          <div className="dm-object-float">
            {course.image ? (
              <img
                src={course.image}
                alt={course.title}
                className="dm-domain-img"
                loading="lazy"
              />
            ) : (
              <IsometricObject icon={course.icon} />
            )}
          </div>
        </div>
      </div>

      <div className="dm-card-body">
        <span className="dm-card-uni">
          {course.university} · {course.months} mo{course.program?.isSampleRecord ? ' · Sample' : ''}
        </span>
        <h3 className="dm-card-title">
          <Link to={course.href} onClick={(e) => e.stopPropagation()}>
            {course.title}
          </Link>
        </h3>
        <p className="dm-card-desc">{course.program.tagline}</p>

        <div className="dm-card-foot">
          <div className="dm-card-fee">
            <span className="dm-card-fee-label">
              {course.program?.isSampleRecord ? 'Sample fee' : 'Programme fee'}
            </span>
            <strong className="dm-card-fee-val">{course.price}</strong>
          </div>
          <Link
            className="dm-card-link"
            to={course.href}
            onClick={(e) => e.stopPropagation()}
          >
            View <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function InDemandCourses() {
  const navigate = useNavigate();
  const { countryCode, currencyCode } = usePlatform();
  const {
    compareNotice,
    isWishlisted,
    isCompared,
    toggleWishlist,
    toggleCompare,
    dismissCompareNotice,
  } = useCourseActions();

  const { courses: publishedCourses } = usePublishedCourses();
  const [activeTab, setActiveTab] = useState('all');
  const [activeCardId, setActiveCardId] = useState(null);

  const courses = useMemo(() => {
    const trendingMapped = TRENDING_COURSES.map((course, idx) => {
      const program =
        publishedCourses.find(
          (item) => item.slug === course.slug || item.id === course.programId
        ) || null;
      if (!program) return null;
      const pricing = coursesService.getCoursePriceForCountry(program, countryCode);
      const visual = classifyProgram(program, idx);
      return {
        ...course,
        ...visual,
        program,
        title: program.title,
        university: program.university,
        degree: program.degree || program.level,
        months: program.months,
        href: `/courses/${program.slug}`,
        price: formatCurrencyAmount(pricing.totalFee, countryCode),
      };
    }).filter(Boolean);

    const usedIds = new Set(trendingMapped.map((c) => c.program.id));
    const extras = publishedCourses
      .filter((p) => !usedIds.has(p.id))
      .sort((a, b) => getDefaultCoursePriority(a) - getDefaultCoursePriority(b) || a.id - b.id)
      .slice(0, Math.max(0, 7 - trendingMapped.length))
      .map((program, idx) => {
        const pricing = coursesService.getCoursePriceForCountry(program, countryCode);
        const visual = classifyProgram(program, trendingMapped.length + idx);
        return {
          ...visual,
          program,
          title: program.title,
          university: program.university,
          degree: program.degree || program.level,
          months: program.months,
          href: `/courses/${program.slug}`,
          price: formatCurrencyAmount(pricing.totalFee, countryCode),
        };
      });

    return [...trendingMapped, ...extras];
  }, [publishedCourses, countryCode]);

  const filteredCourses = useMemo(
    () =>
      activeTab === 'all'
        ? courses
        : courses.filter((c) => c.categories.includes(activeTab)),
    [courses, activeTab]
  );

  const resolvedActiveId =
    activeCardId && filteredCourses.some((c) => c.program.id === activeCardId)
      ? activeCardId
      : filteredCourses[0]?.program.id ?? null;

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    const nextList =
      tabId === 'all'
        ? courses
        : courses.filter((c) => c.categories.includes(tabId));
    if (nextList.length > 0) {
      setActiveCardId(nextList[0].program.id);
    }
  };

  return (
    <div
      id="featured-courses"
      className="dm dm-section"
      role="region"
      aria-labelledby="sh-courses-title"
    >
      <div className="dm-bg-grid" aria-hidden="true" />
      <div className="dm-blob dm-blob--purple" aria-hidden="true" />
      <div className="dm-blob dm-blob--orange" aria-hidden="true" />

      <div className="dm-wrap dm-container">
        <div className="dm-header">
          <div className="dm-pill dm-badge">
            <span className="dm-badge-star" aria-hidden="true">★</span>
            SKILLPATH TRENDING • SPECIALISE TO ACCELERATE
          </div>

          <h2 id="sh-courses-title" className="dm-heading">
            Explore Our{' '}
            <span className="dm-heading-accent">Flagship Programmes.</span>
          </h2>

          <p className="dm-subtitle">
            Browse featured online university programmes from our published catalogue with
            university, qualification, duration, and fee details.
          </p>

          <div
            className="dm-tabs"
            role="tablist"
            aria-label="Filter trending programmes by domain"
          >
            {FILTER_TABS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={`dm-tab${selected ? ' dm-tab--active on' : ''}`}
                  onClick={() => handleTabChange(tab.id)}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {compareNotice && (
          <div className="dm-alert" role="status">
            <span>{compareNotice}</span>
            <button type="button" onClick={dismissCompareNotice}>
              Dismiss
            </button>
          </div>
        )}

        <div className="dm-grid" key={activeTab} role="tabpanel">
          {filteredCourses.map((course, idx) => (
            <CourseCard
              key={course.program.id}
              course={course}
              index={idx}
              isActive={resolvedActiveId === course.program.id}
              onActivate={setActiveCardId}
              saved={isWishlisted(course.program.slug)}
              compared={isCompared(course.program.id)}
              onToggleWishlist={toggleWishlist}
              onToggleCompare={toggleCompare}
              onCardClick={(e) => navigateFromCardClick(e, navigate, course.href)}
            />
          ))}

          <aside
            className="dm-cta-card"
            style={{ '--delay': `${filteredCourses.length * 65}ms` }}
            aria-label="Speak with a career advisor"
          >
            <div className="dm-cta-content">
              <h3 className="dm-cta-title">Your future starts here.</h3>
              <p className="dm-cta-text">
                Compare qualifications, curriculum, duration, and eligibility requirements across university programmes in the catalogue.
              </p>
            </div>

            <div className="dm-cta-actions">
              <a href="#admissions" className="dm-cta-btn dm-cta-btn--primary">
                Speak with Advisor <span aria-hidden="true">→</span>
              </a>
              <Link to="/courses" className="dm-cta-btn dm-cta-btn--ghost">
                Explore All 12+ Tracks
              </Link>
            </div>
          </aside>
        </div>

        <p className="dm-fee-note">
          {getFeeListNotice(currencyCode)} Open any programme to view its qualification, curriculum and subjects, semester structure (where applicable), eligibility requirements, and university details.
        </p>
      </div>
    </div>
  );
}
