import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdmissionIcon } from './AdmissionIcons';

const CATEGORY_META = {
  identity: {
    theme: 'indigo',
    tag: 'Identity Verification',
    hint: 'PDF, JPG, or PNG · Valid & legible copy',
  },
  academic: {
    theme: 'emerald',
    tag: 'Academic Records',
    hint: 'PDF · Official transcripts & certificates',
  },
  experience: {
    theme: 'amber',
    tag: 'Career Profile',
    hint: 'PDF · Updated CV & employment letters',
  },
  supporting: {
    theme: 'rose',
    tag: 'Supporting File',
    hint: 'PDF · Statement of purpose or references',
  },
};

const FALLBACK_THEMES = ['indigo', 'emerald', 'amber', 'rose'];

/**
 * Section 5 – Required Documents.
 * Interactive document readiness checklist with colorful, category-themed
 * cards, staggered scroll-reveal animations, and live readiness progress.
 */
export default function RequiredDocumentsSection({
  documents,
  activeProgramme,
  hasOpenIntake,
}) {
  const sectionRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);
  const [checkedMap, setCheckedMap] = useState({});
  const [filterMode, setFilterMode] = useState('all');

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
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const enrichedDocs = useMemo(
    () =>
      documents.map((doc, idx) => {
        const meta = CATEGORY_META[doc.category] || {
          theme: FALLBACK_THEMES[idx % FALLBACK_THEMES.length],
          tag: 'Application Document',
          hint: 'PDF, JPG, or PNG · Clear digital copy',
        };
        return {
          ...doc,
          theme: meta.theme,
          tag: meta.tag,
          hint: meta.hint,
          isRequired: doc.mandatory !== false,
        };
      }),
    [documents]
  );

  const visibleDocs = useMemo(() => {
    if (filterMode === 'required') return enrichedDocs.filter((d) => d.isRequired);
    if (filterMode === 'optional') return enrichedDocs.filter((d) => !d.isRequired);
    return enrichedDocs;
  }, [enrichedDocs, filterMode]);

  const readyCount = useMemo(
    () => enrichedDocs.filter((d) => Boolean(checkedMap[d.label])).length,
    [enrichedDocs, checkedMap]
  );

  const totalCount = enrichedDocs.length;
  const readyPercent = totalCount > 0 ? Math.round((readyCount / totalCount) * 100) : 0;

  const toggleChecked = (label) => {
    setCheckedMap((prev) => ({
      ...prev,
      [label]: !prev[label],
    }));
  };

  const applyHref =
    activeProgramme && hasOpenIntake
      ? `/apply?course=${encodeURIComponent(activeProgramme.slug)}`
      : '/apply';

  return (
    <section
      id="documents-section"
      ref={sectionRef}
      className={`sh-adm-sec--low sh-adm-docs-section${isVisible ? ' is-visible' : ''}`}
      aria-labelledby="documents-section-heading"
    >
      <div className="sh-adm-container">
        <div className="sh-adm-docs-header">
          <div className="sh-adm-sec-head sh-adm-docs-head">
            <span className="sh-adm-pill sh-adm-docs-pill">
              <span className="sh-adm-docs-pill-dot" aria-hidden="true" />
              Required Documents
            </span>
            <h2 id="documents-section-heading" className="sh-adm-h2">
              Prepare Your Application Documents
            </h2>
            <p className="sh-adm-lead">
              The documents required for admission depend on the selected programme and partner
              institution. Tick off items as you gather them.
            </p>
          </div>

          <div className="sh-adm-docs-readiness" aria-live="polite">
            <div className="sh-adm-docs-readiness__top">
              <span className="sh-adm-docs-readiness__label">Document Readiness</span>
              <span className="sh-adm-docs-readiness__count">
                {readyCount} / {totalCount} Ready
              </span>
            </div>
            <div className="sh-adm-docs-readiness__track" role="progressbar" aria-valuenow={readyPercent} aria-valuemin={0} aria-valuemax={100}>
              <div
                className="sh-adm-docs-readiness__fill"
                style={{ width: `${readyPercent}%` }}
              />
            </div>
            <span className="sh-adm-docs-readiness__sub">
              {readyCount === totalCount && totalCount > 0
                ? 'All listed documents checked — you are ready to apply!'
                : 'Click any card below to mark it as ready'}
            </span>
          </div>
        </div>

        <div className="sh-adm-docs-toolbar">
          <div className="sh-adm-docs-filters" role="group" aria-label="Filter documents">
            {[
              { id: 'all', label: `All (${totalCount})` },
              {
                id: 'required',
                label: `Required (${enrichedDocs.filter((d) => d.isRequired).length})`,
              },
              {
                id: 'optional',
                label: `Optional (${enrichedDocs.filter((d) => !d.isRequired).length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`sh-adm-docs-filter-btn${filterMode === tab.id ? ' is-active' : ''}`}
                onClick={() => setFilterMode(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`sh-adm-docs-grid-pro${visibleDocs.length === 3 ? ' sh-adm-docs-grid-pro--three' : ''}`}
        >
          {visibleDocs.map((doc, idx) => {
            const isChecked = Boolean(checkedMap[doc.label]);
            return (
              <button
                key={doc.label}
                type="button"
                onClick={() => toggleChecked(doc.label)}
                aria-pressed={isChecked}
                className={`sh-adm-doc-card-pro sh-adm-doc-card-pro--${doc.theme}${
                  doc.wide ? ' sh-adm-doc-card-pro--wide' : ''
                }${isChecked ? ' is-checked' : ''}`}
                style={{ '--doc-stagger': `${idx * 85}ms` }}
              >
                <span className="sh-adm-doc-card-pro__glow" aria-hidden="true" />
                <span className="sh-adm-doc-card-pro__bar" aria-hidden="true" />

                <div className="sh-adm-doc-card-pro__top">
                  <div className="sh-adm-doc-card-pro__left-meta">
                    <span className="sh-adm-doc-card-pro__icon" aria-hidden="true">
                      <AdmissionIcon name={doc.icon} />
                    </span>
                    <div className="sh-adm-doc-card-pro__tags">
                      <span className="sh-adm-doc-card-pro__cat">{doc.tag}</span>
                      <span
                        className={`sh-adm-doc-card-pro__badge ${
                          doc.isRequired ? 'is-required' : 'is-optional'
                        }`}
                      >
                        {doc.isRequired ? 'Required' : 'Optional'}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`sh-adm-doc-card-pro__check${isChecked ? ' is-checked' : ''}`}
                    aria-hidden="true"
                  >
                    {isChecked ? <AdmissionIcon name="check_circle" /> : <span className="sh-adm-doc-card-pro__check-ring" />}
                  </span>
                </div>

                <div className="sh-adm-doc-card-pro__body">
                  <h3 className="sh-adm-doc-card-pro__title">{doc.label}</h3>
                  <div className="sh-adm-doc-card-pro__foot">
                    <span className="sh-adm-doc-card-pro__hint">{doc.hint}</span>
                    <span className="sh-adm-doc-card-pro__state">
                      {isChecked ? 'Marked Ready' : 'Mark Ready'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="sh-adm-docs-footer">
          <div className="sh-adm-docs-notice" role="note">
            <span className="sh-adm-docs-notice__icon" aria-hidden="true">
              <AdmissionIcon name="info" />
            </span>
            <p className="sh-adm-docs-notice__text">
              <strong>Important:</strong> The actual required and optional documents will be shown
              during your application based on the configured admission requirements. Do not treat
              this general list as a final document requirement for every programme.
            </p>
          </div>

          <Link to={applyHref} className="sh-adm-docs-cta">
            <span className="sh-adm-docs-cta__shine" aria-hidden="true" />
            <span className="sh-adm-docs-cta__label">Start Your Application</span>
            <span className="sh-adm-docs-cta__arrow" aria-hidden="true">
              <AdmissionIcon name="arrow_forward" />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
