import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdmissionIcon } from './AdmissionIcons';

const GOAL_CHIPS = [
  { id: 'degree', label: 'Get a degree' },
  { id: 'upskill', label: 'Upskill for work' },
  { id: 'switch', label: 'Switch career' },
  { id: 'short', label: 'Short course' },
];

const CARD_ACCENTS = ['orange', 'indigo', 'teal'];

// 13 buildings across full width, 70-160px tall, every third domed, staggered 3-6s window twinkle
const SKYLINE_BUILDINGS = [
  { height: 84, win1Dur: '3.4s', win1Delay: '0.2s', win2Dur: '4.8s', win2Delay: '1.1s' },
  { height: 118, win1Dur: '4.1s', win1Delay: '0.8s', win2Dur: '5.5s', win2Delay: '0.3s' },
  { height: 146, win1Dur: '3.9s', win1Delay: '1.4s', win2Dur: '4.6s', win2Delay: '0.6s' },
  { height: 96, win1Dur: '5.2s', win1Delay: '0.4s', win2Dur: '3.6s', win2Delay: '1.7s' },
  { height: 132, win1Dur: '4.4s', win1Delay: '1.0s', win2Dur: '5.8s', win2Delay: '0.5s' },
  { height: 158, win1Dur: '3.2s', win1Delay: '0.7s', win2Dur: '4.9s', win2Delay: '1.5s' },
  { height: 108, win1Dur: '5.6s', win1Delay: '1.2s', win2Dur: '3.8s', win2Delay: '0.1s' },
  { height: 140, win1Dur: '4.0s', win1Delay: '0.3s', win2Dur: '5.1s', win2Delay: '1.8s' },
  { height: 154, win1Dur: '3.6s', win1Delay: '1.6s', win2Dur: '4.5s', win2Delay: '0.9s' },
  { height: 92, win1Dur: '4.9s', win1Delay: '0.5s', win2Dur: '5.9s', win2Delay: '1.3s' },
  { height: 126, win1Dur: '3.5s', win1Delay: '1.1s', win2Dur: '4.3s', win2Delay: '0.2s' },
  { height: 150, win1Dur: '5.3s', win1Delay: '0.6s', win2Dur: '3.7s', win2Delay: '1.4s' },
  { height: 78, win1Dur: '4.7s', win1Delay: '1.5s', win2Dur: '5.4s', win2Delay: '0.7s' },
];

export function isShortCourseProgramme(course) {
  if (!course) return false;
  const text = `${course.programme || ''} ${course.title || ''} ${course.slug || ''} ${course.degree || ''}`;
  return /short[\s-]*course/i.test(text);
}

function GraduationCapSvg() {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Mortarboard top */}
      <path d="M32 10L4 24L32 38L60 24L32 10Z" fill="#24105c" />
      {/* Cap crown */}
      <path
        d="M16 31V44C16 48.5 23.2 52 32 52C40.8 52 48 48.5 48 44V31L32 39L16 31Z"
        fill="#24105c"
      />
      {/* Orange tassel */}
      <path d="M52 27.5V43" stroke="#b84d08" strokeWidth="3" strokeLinecap="round" />
      <circle cx="52" cy="45.5" r="3.5" fill="#b84d08" />
    </svg>
  );
}

function pickHeroCards(courses, goalId, offeringsBySlug, offeringsFromApi) {
  if (!Array.isArray(courses) || courses.length === 0) return [];

  const scoreCourse = (c) => {
    const offs = offeringsBySlug[c.slug] || [];
    const isOpen = offs.some((o) => Boolean(o.isAcceptingApplications));
    return (isOpen ? 0 : 100) + (c.id || 0) * 0.001;
  };

  const sortByIntake = (list) => [...list].sort((a, b) => scoreCourse(a) - scoreCourse(b));

  if (goalId === 'degree') {
    const ugs = sortByIntake(courses.filter((c) => c.programmeLevel === 'UG'));
    const pgs = sortByIntake(courses.filter((c) => c.programmeLevel === 'PG'));
    const picked = [];
    if (ugs[0]) picked.push(ugs[0]);
    if (pgs[0]) picked.push(pgs[0]);
    if (ugs[1]) picked.push(ugs[1]);
    else if (pgs[1]) picked.push(pgs[1]);
    const remaining = sortByIntake(
      courses.filter(
        (c) => (c.programmeLevel === 'UG' || c.programmeLevel === 'PG') && !picked.includes(c)
      )
    );
    return [...picked, ...remaining].slice(0, 3);
  }

  if (goalId === 'upskill') {
    const certs = sortByIntake(
      courses.filter((c) => c.programmeLevel === 'Certificate' && !isShortCourseProgramme(c))
    );
    if (certs.length >= 3) return certs.slice(0, 3);
    const allCerts = sortByIntake(courses.filter((c) => c.programmeLevel === 'Certificate'));
    return allCerts.slice(0, 3);
  }

  if (goalId === 'switch') {
    const diplomas = sortByIntake(courses.filter((c) => c.programmeLevel === 'Diploma'));
    const certs = sortByIntake(
      courses.filter((c) => c.programmeLevel === 'Certificate' && !isShortCourseProgramme(c))
    );
    const picked = [];
    if (diplomas[0]) picked.push(diplomas[0]);
    if (certs[0]) picked.push(certs[0]);
    if (diplomas[1]) picked.push(diplomas[1]);
    const remaining = sortByIntake(
      courses.filter(
        (c) =>
          (c.programmeLevel === 'Diploma' || c.programmeLevel === 'Certificate') &&
          !picked.includes(c)
      )
    );
    return [...picked, ...remaining].slice(0, 3);
  }

  if (goalId === 'short') {
    const shorts = sortByIntake(courses.filter(isShortCourseProgramme));
    if (shorts.length >= 3) return shorts.slice(0, 3);
    const fallbackCerts = sortByIntake(
      courses.filter(
        (c) => c.programmeLevel === 'Certificate' && !shorts.includes(c)
      )
    ).sort((a, b) => Number(a.months || 99) - Number(b.months || 99));
    return [...shorts, ...fallbackCerts].slice(0, 3);
  }

  return sortByIntake(courses).slice(0, 3);
}

export default function AdmissionsHeroSection({
  courses,
  loading,
  offeringsBySlug,
  offeringsFromApi,
  activeProgramme,
  hasOpenIntake,
}) {
  const [selectedGoal, setSelectedGoal] = useState('degree');

  const heroCards = useMemo(
    () => pickHeroCards(courses, selectedGoal, offeringsBySlug, offeringsFromApi),
    [courses, selectedGoal, offeringsBySlug, offeringsFromApi]
  );

  const applyHref =
    activeProgramme && hasOpenIntake
      ? `/apply?course=${encodeURIComponent(activeProgramme.slug)}`
      : '/apply';

  return (
    <section
      className="sh-adm-campus-hero"
      aria-labelledby="admission-hero-heading"
    >
      {/* Decorative background layers */}
      <div className="sh-adm-hero-bg" aria-hidden="true">
        <div className="sh-adm-caps-layer">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className={`sh-adm-cap sh-adm-cap--${n}`}>
              <GraduationCapSvg />
            </div>
          ))}
        </div>

        <div className="sh-adm-skyline">
          {SKYLINE_BUILDINGS.map((b, idx) => {
            const isLight = idx % 2 === 0;
            const isDomed = (idx + 1) % 3 === 0;
            return (
              <div
                key={idx}
                className={`sh-adm-bldg ${isLight ? 'sh-adm-bldg--light' : 'sh-adm-bldg--mid'}${
                  isDomed ? ' sh-adm-bldg--domed' : ''
                }`}
                style={{ height: `${b.height}px` }}
              >
                <span
                  className="sh-adm-bldg__win"
                  style={{ animationDuration: b.win1Dur, animationDelay: b.win1Delay }}
                />
                <span
                  className="sh-adm-bldg__win"
                  style={{ animationDuration: b.win2Dur, animationDelay: b.win2Delay }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Centred Hero Content */}
      <div className="sh-adm-top-container">
        <div className="sh-adm-campus-hero__inner">
          <h1 id="admission-hero-heading" className="sh-adm-campus-hero__h1">
            What do you want to achieve?
          </h1>

          <p className="sh-adm-campus-hero__sub">
            Undergraduate, postgraduate, diploma and professional programmes from partner
            institutions.
          </p>

          <div
            className="sh-adm-goal-chips"
            role="group"
            aria-label="Choose your learning goal"
          >
            {GOAL_CHIPS.map((chip) => {
              const isActive = selectedGoal === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setSelectedGoal(chip.id)}
                  aria-pressed={isActive}
                  className={`sh-adm-goal-chip${isActive ? ' is-active' : ''}`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <div className="sh-adm-hero-cards" aria-live="polite">
            {loading && courses.length === 0 ? (
              CARD_ACCENTS.map((accent, idx) => (
                <div
                  key={accent}
                  className={`sh-adm-hero-card sh-adm-hero-card--skeleton sh-adm-hero-card--${idx}`}
                  aria-hidden="true"
                >
                  <span className={`sh-adm-hero-card__bar sh-adm-hero-card__bar--${accent}`} />
                  <div className="sh-adm-skel-line" style={{ width: '48%' }} />
                  <div className="sh-adm-skel-line sh-adm-skel-line--lg" />
                  <div className="sh-adm-skel-line sh-adm-skel-line--sm" />
                </div>
              ))
            ) : heroCards.length > 0 ? (
              heroCards.map((course, idx) => {
                const accent = CARD_ACCENTS[idx % CARD_ACCENTS.length];
                const courseOffs = offeringsBySlug[course.slug] || [];
                const courseOpen = courseOffs.some((o) => Boolean(o.isAcceptingApplications));
                const primaryMode = (course.learningModes && course.learningModes[0]) || 'Online';
                const intakeLabel = offeringsFromApi
                  ? courseOpen
                    ? `${primaryMode} · Open intake`
                    : `${primaryMode} · Upcoming intake`
                  : `${primaryMode} · Open intake`;

                return (
                  <Link
                    key={course.slug}
                    to={`/courses/${encodeURIComponent(course.slug)}`}
                    className={`sh-adm-hero-card sh-adm-hero-card--${idx}`}
                  >
                    <span
                      className={`sh-adm-hero-card__bar sh-adm-hero-card__bar--${accent}`}
                      aria-hidden="true"
                    />
                    <div className="sh-adm-hero-card__meta">
                      {course.programme || course.programmeLevel} · {course.months} Months
                    </div>
                    <h2 className="sh-adm-hero-card__title">{course.title}</h2>
                    <div
                      className={`sh-adm-hero-card__intake${
                        offeringsFromApi && !courseOpen ? ' is-closed' : ''
                      }`}
                    >
                      <span className="sh-adm-hero-card__dot" aria-hidden="true" />
                      <span>{intakeLabel}</span>
                    </div>
                  </Link>
                );
              })
            ) : (
              <div className="sh-adm-hero-empty">
                No published programmes are currently available for this goal. Explore all
                programmes below to view the full catalogue.
              </div>
            )}
          </div>

          <div className="sh-adm-campus-hero__actions">
            <Link to="/courses" className="sh-adm-top-btn sh-adm-top-btn--primary">
              <span>Explore programmes</span>
              <AdmissionIcon name="arrow_forward" />
            </Link>
            <Link to={applyHref} className="sh-adm-top-btn sh-adm-top-btn--secondary">
              <span>Apply for admission</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
