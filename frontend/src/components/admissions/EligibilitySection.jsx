import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdmissionIcon } from './AdmissionIcons';

/**
 * Section 4 – Eligibility Requirements.
 * Displays programme-specific or general admission criteria with staggered
 * scroll-reveal animations, status indicators, and hover micro-interactions.
 */
export default function EligibilitySection({
  activeProgramme,
  primaryOffering,
  qualificationEligibility,
}) {
  const sectionRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (motionQuery?.matches || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return undefined;
    }

    const node = sectionRef.current;
    if (!node) {
      setIsVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const criteriaItems = useMemo(() => {
    if (activeProgramme) {
      const qualConfirmed =
        qualificationEligibility &&
        qualificationEligibility !== 'To be confirmed by institution';
      const marksConfirmed = Boolean(primaryOffering?.minMarksRequirement);
      const workConfirmed = Boolean(primaryOffering?.workExperienceRequirement);

      return [
        {
          code: '01',
          icon: 'school',
          title: 'Required Previous Academic Qualification',
          desc: qualConfirmed
            ? qualificationEligibility
            : 'Pending institutional confirmation',
          status: qualConfirmed ? 'confirmed' : 'pending',
          statusLabel: qualConfirmed ? 'Approved Rule' : 'Pending Confirmation',
        },
        {
          code: '02',
          icon: 'fact_check',
          title: 'Minimum Academic Marks or Grades',
          desc:
            primaryOffering?.minMarksRequirement ||
            'Pending institutional confirmation',
          status: marksConfirmed ? 'confirmed' : 'pending',
          statusLabel: marksConfirmed ? 'Approved Rule' : 'Pending Confirmation',
        },
        {
          code: '03',
          icon: 'work',
          title: 'Relevant Work Experience',
          desc:
            primaryOffering?.workExperienceRequirement ||
            'Pending institutional confirmation',
          status: workConfirmed ? 'confirmed' : 'pending',
          statusLabel: workConfirmed ? 'Approved Rule' : 'Pending Confirmation',
        },
        {
          code: '04',
          icon: 'description',
          title: 'Additional Programme-Specific Requirements',
          desc: `${activeProgramme.programmeLevel} · ${activeProgramme.academicStream} · ${activeProgramme.months} Months · ${(activeProgramme.learningModes || []).join(' / ')}`,
          status: 'confirmed',
          statusLabel: 'Programme Scope',
        },
      ];
    }

    return [
      {
        code: '01',
        icon: 'school',
        title: 'Required Previous Academic Qualification',
        desc: 'Select a programme above to view approved qualification requirements or pending confirmation status.',
        status: 'neutral',
        statusLabel: 'Select Programme',
      },
      {
        code: '02',
        icon: 'fact_check',
        title: 'Minimum Academic Marks or Grades',
        desc: 'Pending institutional confirmation (varies by selected partner offering).',
        status: 'pending',
        statusLabel: 'Pending Confirmation',
      },
      {
        code: '03',
        icon: 'work',
        title: 'Relevant Work Experience',
        desc: 'Pending institutional confirmation (where applicable to the programme).',
        status: 'pending',
        statusLabel: 'Pending Confirmation',
      },
    ];
  }, [activeProgramme, primaryOffering, qualificationEligibility]);

  return (
    <section
      id="eligibility-section"
      ref={sectionRef}
      className={`sh-adm-elig-section${isVisible ? ' is-visible' : ''}`}
      aria-labelledby="eligibility-section-heading"
    >
      <div className="sh-adm-elig-bg" aria-hidden="true">
        <div className="sh-adm-elig-rings sh-adm-elig-rings--tr">
          <span className="sh-adm-elig-ring sh-adm-elig-ring--1">
            <span className="sh-adm-elig-ring-dot sh-adm-elig-ring-dot--orange" />
          </span>
          <span className="sh-adm-elig-ring sh-adm-elig-ring--2">
            <span className="sh-adm-elig-ring-dot sh-adm-elig-ring-dot--indigo" />
          </span>
          <span className="sh-adm-elig-ring sh-adm-elig-ring--3">
            <span className="sh-adm-elig-ring-dot sh-adm-elig-ring-dot--teal" />
          </span>
        </div>

        <div className="sh-adm-elig-rings sh-adm-elig-rings--bl">
          <span className="sh-adm-elig-ring sh-adm-elig-ring--1">
            <span className="sh-adm-elig-ring-dot sh-adm-elig-ring-dot--orange" />
          </span>
          <span className="sh-adm-elig-ring sh-adm-elig-ring--2">
            <span className="sh-adm-elig-ring-dot sh-adm-elig-ring-dot--indigo" />
          </span>
          <span className="sh-adm-elig-ring sh-adm-elig-ring--3">
            <span className="sh-adm-elig-ring-dot sh-adm-elig-ring-dot--teal" />
          </span>
        </div>
      </div>

      <div className="sh-adm-elig-container">
        <div className="sh-adm-elig-header">
          <span className="sh-adm-pill sh-adm-elig-pill">
            <span className="sh-adm-elig-pill-dot" aria-hidden="true" />
            Eligibility Information
          </span>
          <h2 id="eligibility-section-heading" className="sh-adm-elig-title">
            Understand the Admission Requirements
          </h2>
          <p className="sh-adm-elig-subtitle">
            Eligibility requirements depend on the selected programme and the applicable partner
            institution&apos;s approved admission rules.
          </p>

          <div
            className={`sh-adm-elig-context-chip${activeProgramme ? ' is-active' : ''}`}
            aria-live="polite"
          >
            <span className="sh-adm-elig-context-dot" aria-hidden="true" />
            <div className="sh-adm-elig-context-text">
              <span className="sh-adm-elig-context-label">
                {activeProgramme ? 'Active Programme' : 'Viewing Mode'}
              </span>
              <span className="sh-adm-elig-context-value">
                {activeProgramme
                  ? activeProgramme.title
                  : 'General Partner Guidelines'}
              </span>
            </div>
          </div>
        </div>

        <div
          className={`sh-adm-elig-track${criteriaItems.length === 4 ? ' sh-adm-elig-track--four' : ' sh-adm-elig-track--three'}`}
        >
          <div className="sh-adm-elig-line" aria-hidden="true" />

          <div className="sh-adm-elig-cards">
            {criteriaItems.map((item, idx) => (
              <div
                key={item.title}
                className="sh-adm-elig-step"
                style={{ '--elig-stagger': `${idx * 0.15}s` }}
              >
                <div className="sh-adm-elig-circle" aria-hidden="true">
                  <span>{item.code}</span>
                </div>

                <article className="sh-adm-elig-card">
                  <div className="sh-adm-elig-card__top">
                    <span className="sh-adm-elig-icon-tile" aria-hidden="true">
                      <AdmissionIcon name={item.icon} />
                    </span>

                    <span
                      className={`sh-adm-elig-status sh-adm-elig-status--${item.status}`}
                    >
                      <span className="sh-adm-elig-status-dot" aria-hidden="true" />
                      {item.statusLabel}
                    </span>
                  </div>

                  <div className="sh-adm-elig-card__body">
                    <h3 className="sh-adm-elig-card__title">{item.title}</h3>
                    <p className="sh-adm-elig-card__desc">{item.desc}</p>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>

        <div className="sh-adm-elig-footer">
          <div className="sh-adm-elig-notice">
            <span className="sh-adm-elig-notice__icon" aria-hidden="true">
              <AdmissionIcon name="info" />
            </span>
            <div className="sh-adm-elig-notice__content">
              <span className="sh-adm-elig-notice__title">
                Admission Verification Policy
              </span>
              <p className="sh-adm-elig-notice__text">
                Eligibility information is displayed based on available approved programme data.
                If a requirement has not yet been confirmed by the institution, it will be marked
                as pending confirmation. Final eligibility is determined during admission
                verification.
              </p>
            </div>
          </div>

          <Link to="/eligibility" className="sh-adm-elig-cta">
            <span className="sh-adm-elig-cta__shine" aria-hidden="true" />
            <span className="sh-adm-elig-cta__label">Explore Programme Requirements</span>
            <span className="sh-adm-elig-cta__arrow" aria-hidden="true">
              <AdmissionIcon name="arrow_forward" />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
