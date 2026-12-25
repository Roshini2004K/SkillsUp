import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import CertificateCard from '../../components/CertificateCard';
import { usePlatform } from '../../context/PlatformContext';
import { verifyCertificateById } from '../../api/backendApi';
import { formatCurrencyAmount } from '../../services/countryCurrencyService';
import { coursesService, usePublishedCourses } from '../../services/domainServices';
import {
  buildCareerPathways,
  buildUniversitiesList,
  CAREERS_CONTENT,
  RESOURCES_CATEGORIES,
  RESOURCES_CONTENT,
  RESOURCES_ITEMS,
  SCHOLARSHIPS_CONTENT,
  UNIVERSITIES_CONTENT,
  VERIFY_CONTENT,
} from '../../data/batch2PublicContent';
import '../../styles/batch2Public.css';

function Batch2Shell({ children }) {
  return (
    <div className="sp-shell b2-page">
      <Header alwaysSolid />
      <main id="main-content">{children}</main>
      <Footer variant="navy" />
    </div>
  );
}

function FaqAccordionList({ items }) {
  return (
    <div className="b2-faq-list">
      {items.map((item, idx) => (
        <details key={item.question} className="b2-faq-item" open={idx === 0}>
          <summary>
            <span>{item.question}</span>
            <span className="b2-pill" aria-hidden="true">
              +
            </span>
          </summary>
          <div className="b2-faq-answer">{item.answer}</div>
        </details>
      ))}
    </div>
  );
}

/* ==================== 1. /universities ==================== */
export function UniversitiesPage() {
  const { countryCode } = usePlatform();
  const { courses, metadata } = usePublishedCourses();
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('All');
  const [fieldFilter, setFieldFilter] = useState('All');

  const universitiesList = useMemo(() => buildUniversitiesList(courses), [courses]);
  const programFields = metadata.fields;

  const filteredUniversities = useMemo(() => {
    const q = search.trim().toLowerCase();
    return universitiesList.filter((uni) => {
      if (modeFilter === 'Hybrid' && !uni.hasHybrid) return false;
      if (modeFilter === 'OnlineOnly' && uni.hasHybrid) return false;
      if (fieldFilter !== 'All' && !uni.fields.includes(fieldFilter)) return false;
      if (q) {
        const hay = `${uni.name} ${uni.fields.join(' ')} ${uni.courses.map((c) => c.title).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [universitiesList, search, modeFilter, fieldFilter]);

  return (
    <Batch2Shell>
      {/* Hero */}
      <section className="b2-hero" aria-labelledby="uni-hero-h">
        <div className="b2-wrap b2-hero-inner">
          <div>
            <span className="b2-eyebrow-pill">
              <span className="b2-eyebrow-dot" aria-hidden="true" />
              {UNIVERSITIES_CONTENT.eyebrow}
            </span>
            <h1 id="uni-hero-h">{UNIVERSITIES_CONTENT.title}</h1>
            <p className="b2-hero-lead">{UNIVERSITIES_CONTENT.lead}</p>
            <div className="b2-hero-actions">
              <a href="#universities-directory" className="b2-btn b2-btn--hero-solid">
                Browse partner institutions ↓
              </a>
              <Link to="/courses" className="b2-btn b2-btn--hero-outline">
                Compare all {courses.length} courses
              </Link>
            </div>
          </div>

          <aside className="b2-hero-card" aria-label="Partnership overview metrics">
            <div className="b2-hero-card-label">Catalog Summary (Sample)</div>
            <div className="b2-hero-stat-grid">
              <div className="b2-hero-stat">
                <strong>{universitiesList.length}</strong>
                <span>Partner institutions</span>
              </div>
              <div className="b2-hero-stat">
                <strong>{courses.length}</strong>
                <span>Active tracks</span>
              </div>
              <div className="b2-hero-stat">
                <strong>{programFields.length}</strong>
                <span>Specialisations</span>
              </div>
              <div className="b2-hero-stat">
                <strong>Online / Hybrid</strong>
                <span>Delivery formats</span>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Partnership Model */}
      <section className="b2-section b2-section--white" aria-labelledby="uni-model-h">
        <div className="b2-wrap">
          <div className="b2-sec-head">
            <span className="b2-sec-eyebrow">Academic Partnership Model</span>
            <h2 id="uni-model-h" className="b2-sec-title">
              How partner institutions collaborate with SkillsPath
            </h2>
            <p className="b2-sec-sub">{UNIVERSITIES_CONTENT.disclaimer}</p>
          </div>

          <div className="b2-grid-3">
            {UNIVERSITIES_CONTENT.modelCards.map((card) => (
              <article key={card.title} className="b2-card">
                <h3>{card.title}</h3>
                <p>{card.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Directory + Search & Filters */}
      <section id="universities-directory" className="b2-section" aria-labelledby="uni-dir-h">
        <div className="b2-wrap">
          <div className="b2-sec-head">
            <span className="b2-sec-eyebrow">Institution Directory</span>
            <h2 id="uni-dir-h" className="b2-sec-title">
              Partner universities &amp; associated programmes
            </h2>
          </div>

          <div className="b2-banner b2-banner--warn" role="note">
            <span>{UNIVERSITIES_CONTENT.disclaimer}</span>
          </div>

          <div className="b2-toolbar" role="region" aria-label="Filter partner universities">
            <input
              type="search"
              className="b2-search-input"
              aria-label="Search universities or programmes"
              placeholder="Search institution, field or course..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <div className="b2-filter-pills" role="group" aria-label="Delivery format filter">
              {[
                { id: 'All', label: 'All formats' },
                { id: 'Hybrid', label: 'Includes Hybrid' },
                { id: 'OnlineOnly', label: '100% Online' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`b2-filter-pill${modeFilter === opt.id ? ' is-active' : ''}`}
                  aria-pressed={modeFilter === opt.id}
                  onClick={() => setModeFilter(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="b2-filter-pills" role="group" aria-label="Specialisation filter">
              {['All', ...programFields].map((field) => (
                <button
                  key={field}
                  type="button"
                  className={`b2-filter-pill${fieldFilter === field ? ' is-active' : ''}`}
                  aria-pressed={fieldFilter === field}
                  onClick={() => setFieldFilter(field)}
                >
                  {field}
                </button>
              ))}
            </div>
          </div>

          {filteredUniversities.length === 0 ? (
            <div className="b2-card" role="status">
              <h3>No matching institutions</h3>
              <p>Try clearing your search term or switching filters.</p>
              <div style={{ marginTop: 14 }}>
                <button
                  type="button"
                  className="b2-btn b2-btn--secondary b2-btn--sm"
                  onClick={() => {
                    setSearch('');
                    setModeFilter('All');
                    setFieldFilter('All');
                  }}
                >
                  Reset filters
                </button>
              </div>
            </div>
          ) : (
            <div className="b2-grid-2">
              {filteredUniversities.map((uni) => (
                <article key={uni.id} className="b2-card">
                  <div className="b2-uni-head">
                    <div className="b2-uni-badge">
                      <span className="b2-uni-mono" aria-hidden="true">
                        {uni.monogram}
                      </span>
                      <div>
                        <h3>{uni.name}</h3>
                        <span className="b2-pill">{uni.deliveryMode}</span>
                      </div>
                    </div>
                  </div>

                  <div className="b2-chip-list" style={{ marginTop: 0, marginBottom: 10 }}>
                    <span className="b2-pill b2-pill--ok">{uni.catalogStatus}</span>
                    <span className="b2-pill b2-pill--warn">{uni.accreditationStatus}</span>
                    <span className="b2-pill">Sample Preview</span>
                  </div>

                  <p>{uni.overview}</p>

                  <div className="b2-chip-list">
                    <span className="b2-pill">{uni.courseCount} programmes</span>
                    <span className="b2-pill">{uni.durationLabel}</span>
                    {uni.fields.map((f) => (
                      <span key={f} className="b2-pill">
                        {f}
                      </span>
                    ))}
                  </div>

                  <div className="b2-uni-courses">
                    {uni.courses.map((course) => {
                      const pricing = coursesService.getCoursePriceForCountry(course, countryCode);
                      return (
                        <Link
                          key={course.id}
                          to={`/courses/${course.slug}`}
                          className="b2-course-mini"
                        >
                          <span>{course.title}</span>
                          <span style={{ color: 'var(--b2-deep)', whiteSpace: 'nowrap' }}>
                            {formatCurrencyAmount(pricing.totalFee, countryCode)} →
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Benefits & How It Works */}
      <section className="b2-section b2-section--white" aria-labelledby="uni-benefits-h">
        <div className="b2-wrap">
          <div className="b2-sec-head">
            <span className="b2-sec-eyebrow">Learner Experience</span>
            <h2 id="uni-benefits-h" className="b2-sec-title">
              Benefits of multi-institution discovery
            </h2>
          </div>

          <div className="b2-grid-2">
            {UNIVERSITIES_CONTENT.benefits.map((b) => (
              <article key={b.title} className="b2-card">
                <h3>{b.title}</h3>
                <p>{b.desc}</p>
              </article>
            ))}
          </div>

          <div className="b2-sec-head" style={{ marginTop: 48 }}>
            <span className="b2-sec-eyebrow">Delivery Lifecycle</span>
            <h2 className="b2-sec-title">How university partnerships work</h2>
          </div>

          <div className="b2-grid-4">
            {UNIVERSITIES_CONTENT.howItWorks.map((step) => (
              <article key={step.step} className="b2-card">
                <span className="b2-step-num">{step.step}</span>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs + CTA */}
      <section className="b2-section" aria-labelledby="uni-faq-h">
        <div className="b2-wrap">
          <div className="b2-sec-head">
            <span className="b2-sec-eyebrow">Questions</span>
            <h2 id="uni-faq-h" className="b2-sec-title">
              Partnership &amp; delivery FAQs
            </h2>
          </div>
          <FaqAccordionList items={UNIVERSITIES_CONTENT.faqs} />

          <div className="b2-cta-band" style={{ marginTop: 48 }}>
            <div>
              <h2>Questions about an institution or track?</h2>
              <p>Speak with our admissions team to compare university programmes, formats and intakes.</p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link
                to="/contact?subject=Partner+University+Enquiry#apply"
                className="b2-btn b2-btn--hero-solid"
              >
                Talk to admissions
              </Link>
              <Link to="/degree" className="b2-btn b2-btn--hero-outline">
                View degree validity
              </Link>
            </div>
          </div>
        </div>
      </section>
    </Batch2Shell>
  );
}

/* ==================== 2. /scholarships ==================== */
export function ScholarshipsPage() {
  const [expandedIds, setExpandedIds] = useState({ merit: true });

  const toggleCat = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <Batch2Shell>
      <section className="b2-hero" aria-labelledby="schol-hero-h">
        <div className="b2-wrap b2-hero-inner">
          <div>
            <span className="b2-eyebrow-pill">
              <span className="b2-eyebrow-dot" aria-hidden="true" />
              {SCHOLARSHIPS_CONTENT.eyebrow}
            </span>
            <h1 id="schol-hero-h">{SCHOLARSHIPS_CONTENT.title}</h1>
            <p className="b2-hero-lead">{SCHOLARSHIPS_CONTENT.lead}</p>
            <div className="b2-hero-actions">
              <Link to="/fees" className="b2-btn b2-btn--hero-solid">
                Open Fees &amp; EMI Estimator
              </Link>
              <Link
                to="/contact?subject=Scholarship+Availability+Enquiry#apply"
                className="b2-btn b2-btn--hero-outline"
              >
                Enquire about current cohort availability
              </Link>
            </div>
          </div>

          <aside className="b2-hero-card" aria-label="Verification status notice">
            <div className="b2-hero-card-label">Confirmation Status</div>
            <p style={{ margin: 0, fontSize: 14.5, color: 'rgba(255,255,255,0.92)' }}>
              Scholarship percentages, cohort quotas and eligibility rules remain subject to partner
              university sign-off. Static tuition schedules across 9 markets can be previewed live on{' '}
              <Link to="/fees" style={{ color: '#fff', fontWeight: 700 }}>
                Fees &amp; Financing
              </Link>
              .
            </p>
          </aside>
        </div>
      </section>

      <section className="b2-section" aria-labelledby="schol-cat-h">
        <div className="b2-wrap">
          <div className="b2-banner b2-banner--warn" role="note">
            <span>{SCHOLARSHIPS_CONTENT.notice}</span>
          </div>

          <div className="b2-sec-head">
            <span className="b2-sec-eyebrow">Support Categories</span>
            <h2 id="schol-cat-h" className="b2-sec-title">
              Planned financial assistance &amp; instalment options
            </h2>
            <p className="b2-sec-sub">
              Expand each category below to inspect typical scope and confirmation requirements.
            </p>
          </div>

          <div className="b2-grid-2">
            {SCHOLARSHIPS_CONTENT.categories.map((cat) => {
              const isOpen = !!expandedIds[cat.id];
              return (
                <article key={cat.id} className="b2-card">
                  <div className="b2-uni-head">
                    <span className={`b2-pill ${cat.confirmed ? 'b2-pill--ok' : 'b2-pill--warn'}`}>
                      {cat.status}
                    </span>
                    <button
                      type="button"
                      className="b2-btn b2-btn--secondary b2-btn--sm"
                      aria-expanded={isOpen}
                      onClick={() => toggleCat(cat.id)}
                    >
                      {isOpen ? 'Hide details' : 'View details'}
                    </button>
                  </div>

                  <h3>{cat.title}</h3>
                  <p>{cat.summary}</p>

                  {isOpen && (
                    <div
                      style={{
                        marginTop: 14,
                        paddingTop: 14,
                        borderTop: '1px dashed var(--b2-line)',
                      }}
                    >
                      <p style={{ marginBottom: 10 }}>{cat.details}</p>
                      <ul className="b2-check-list">
                        {cat.criteria.map((c) => (
                          <li key={c}>
                            <span className="b2-check-dot" aria-hidden="true">
                              ✓
                            </span>
                            <span>{c}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Process, Documents & Conditions */}
      <section className="b2-section b2-section--white" aria-labelledby="schol-proc-h">
        <div className="b2-wrap">
          <div className="b2-sec-head">
            <span className="b2-sec-eyebrow">How Financial Review Works</span>
            <h2 id="schol-proc-h" className="b2-sec-title">
              Application sequence &amp; eligibility expectations
            </h2>
          </div>

          <div className="b2-grid-4">
            {SCHOLARSHIPS_CONTENT.steps.map((s) => (
              <article key={s.step} className="b2-card">
                <span className="b2-step-num">{s.step}</span>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </article>
            ))}
          </div>

          <div className="b2-grid-2" style={{ marginTop: 28 }}>
            <article className="b2-card">
              <h3>Expected supporting documents</h3>
              <ul className="b2-check-list" style={{ marginTop: 12 }}>
                {SCHOLARSHIPS_CONTENT.documents.map((doc) => (
                  <li key={doc}>
                    <span className="b2-check-dot" aria-hidden="true">
                      ✓
                    </span>
                    <span>{doc}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="b2-card">
              <h3>Important conditions &amp; limitations</h3>
              <ul className="b2-check-list" style={{ marginTop: 12 }}>
                {SCHOLARSHIPS_CONTENT.limitations.map((lim) => (
                  <li key={lim}>
                    <span className="b2-check-dot" aria-hidden="true">
                      !
                    </span>
                    <span>{lim}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>

      {/* FAQs & CTA */}
      <section className="b2-section" aria-labelledby="schol-faq-h">
        <div className="b2-wrap">
          <div className="b2-sec-head">
            <span className="b2-sec-eyebrow">Questions</span>
            <h2 id="schol-faq-h" className="b2-sec-title">
              Scholarships &amp; financing FAQs
            </h2>
          </div>
          <FaqAccordionList items={SCHOLARSHIPS_CONTENT.faqs} />

          <div className="b2-cta-band" style={{ marginTop: 48 }}>
            <div>
              <h2>Check current cohort fee options</h2>
              <p>Review country-based tuition schedules or ask an advisor before starting your application.</p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link
                to="/contact?subject=Scholarship+%26+EMI+Eligibility#apply"
                className="b2-btn b2-btn--hero-solid"
              >
                Ask an advisor
              </Link>
              <Link to="/courses" className="b2-btn b2-btn--hero-outline">
                Browse all courses
              </Link>
            </div>
          </div>
        </div>
      </section>
    </Batch2Shell>
  );
}

/* ==================== 3. /careers ==================== */
export function CareersPage() {
  const { courses, metadata } = usePublishedCourses();
  const [selectedField, setSelectedField] = useState('All');

  const pathways = useMemo(() => buildCareerPathways(courses), [courses]);
  const programFields = metadata.fields;

  const visiblePathways = useMemo(() => {
    if (selectedField === 'All') return pathways;
    return pathways.filter((p) => p.field === selectedField);
  }, [pathways, selectedField]);

  return (
    <Batch2Shell>
      <section className="b2-hero" aria-labelledby="car-hero-h">
        <div className="b2-wrap b2-hero-inner">
          <div>
            <span className="b2-eyebrow-pill">
              <span className="b2-eyebrow-dot" aria-hidden="true" />
              {CAREERS_CONTENT.eyebrow}
            </span>
            <h1 id="car-hero-h">{CAREERS_CONTENT.title}</h1>
            <p className="b2-hero-lead">{CAREERS_CONTENT.lead}</p>
            <div className="b2-hero-actions">
              <Link to="/courses" className="b2-btn b2-btn--hero-solid">
                Explore programmes by career track
              </Link>
              <Link
                to="/contact?subject=Career+Pathway+Advice#apply"
                className="b2-btn b2-btn--hero-outline"
              >
                Discuss career goals with an advisor
              </Link>
            </div>
          </div>

          <aside className="b2-hero-card" aria-label="Career readiness scope">
            <div className="b2-hero-card-label">Support Scope</div>
            <div className="b2-hero-stat-grid">
              <div className="b2-hero-stat">
                <strong>{CAREERS_CONTENT.services.length}</strong>
                <span>Support areas</span>
              </div>
              <div className="b2-hero-stat">
                <strong>{programFields.length}</strong>
                <span>Industry domains</span>
              </div>
              <div className="b2-hero-stat">
                <strong>Capstones</strong>
                <span>Applied portfolios</span>
              </div>
              <div className="b2-hero-stat">
                <strong>Honest</strong>
                <span>No fake placement stats</span>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Approach + Honesty Notice */}
      <section className="b2-section b2-section--white" aria-labelledby="car-app-h">
        <div className="b2-wrap">
          <div className="b2-banner b2-banner--warn" role="note">
            <span>{CAREERS_CONTENT.honestyNotice}</span>
          </div>

          <div className="b2-sec-head">
            <span className="b2-sec-eyebrow">Development Approach</span>
            <h2 id="car-app-h" className="b2-sec-title">
              How study turns into measurable professional readiness
            </h2>
          </div>

          <div className="b2-grid-3">
            {CAREERS_CONTENT.approachCards.map((c) => (
              <article key={c.title} className="b2-card">
                <h3>{c.title}</h3>
                <p>{c.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Career Support Services */}
      <section className="b2-section" aria-labelledby="car-srv-h">
        <div className="b2-wrap">
          <div className="b2-sec-head">
            <span className="b2-sec-eyebrow">Support Services</span>
            <h2 id="car-srv-h" className="b2-sec-title">
              Resume, portfolio, interview &amp; mentorship clinics
            </h2>
          </div>

          <div className="b2-grid-3">
            {CAREERS_CONTENT.services.map((srv) => (
              <article key={srv.id} className="b2-card">
                <span className="b2-pill" style={{ marginBottom: 10 }}>
                  {srv.tag}
                </span>
                <h3>{srv.title}</h3>
                <p>{srv.desc}</p>
              </article>
            ))}
          </div>

          <div className="b2-card" style={{ marginTop: 24 }}>
            <h3>Industry-oriented learning integration</h3>
            <ul className="b2-check-list" style={{ marginTop: 12 }}>
              {CAREERS_CONTENT.industryLearning.map((item) => (
                <li key={item}>
                  <span className="b2-check-dot" aria-hidden="true">
                    ✓
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Career Pathways by Programme */}
      <section className="b2-section b2-section--white" aria-labelledby="car-path-h">
        <div className="b2-wrap">
          <div className="b2-sec-head">
            <span className="b2-sec-eyebrow">Programme Alignment</span>
            <h2 id="car-path-h" className="b2-sec-title">
              Career pathways across MBA &amp; PG Diploma domains
            </h2>
          </div>

          <div className="b2-filter-pills" style={{ marginBottom: 24 }} role="group" aria-label="Filter career pathways">
            {['All', ...programFields].map((f) => (
              <button
                key={f}
                type="button"
                className={`b2-filter-pill${selectedField === f ? ' is-active' : ''}`}
                aria-pressed={selectedField === f}
                onClick={() => setSelectedField(f)}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="b2-grid-2">
            {visiblePathways.map((path) => (
              <article key={path.field} className="b2-card">
                <span className="b2-pill" style={{ marginBottom: 10 }}>
                  {path.field}
                </span>
                <h3>Target roles aligned with {path.field}</h3>
                <p style={{ marginBottom: 12 }}>{path.whoFor}</p>

                <div className="b2-chip-list">
                  {path.roles.map((r) => (
                    <span key={r} className="b2-pill b2-pill--ok">
                      {r}
                    </span>
                  ))}
                </div>

                <div className="b2-uni-courses">
                  {path.courses.map((course) => (
                    <Link
                      key={course.id}
                      to={`/courses/${course.slug}`}
                      className="b2-course-mini"
                    >
                      <span>
                        {course.title} ({course.months} mo)
                      </span>
                      <span style={{ color: 'var(--b2-deep)' }}>View course →</span>
                    </Link>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs & CTA */}
      <section className="b2-section" aria-labelledby="car-faq-h">
        <div className="b2-wrap">
          <div className="b2-sec-head">
            <span className="b2-sec-eyebrow">Questions</span>
            <h2 id="car-faq-h" className="b2-sec-title">
              Career support FAQs
            </h2>
          </div>
          <FaqAccordionList items={CAREERS_CONTENT.faqs} />

          <div className="b2-cta-band" style={{ marginTop: 48 }}>
            <div>
              <h2>Not sure which track matches your career goals?</h2>
              <p>
                {courses.length > 0
                  ? `Compare all ${courses.length} published programmes or request an individual curriculum & career fit conversation.`
                  : 'Compare all published programmes or request an individual curriculum & career fit conversation.'}
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link
                to="/contact?subject=Career+Support+%26+Course+Fit#apply"
                className="b2-btn b2-btn--hero-solid"
              >
                Talk to an advisor
              </Link>
              <Link to="/courses" className="b2-btn b2-btn--hero-outline">
                Browse courses
              </Link>
            </div>
          </div>
        </div>
      </section>
    </Batch2Shell>
  );
}

/* ==================== 4. /resources ==================== */
export function ResourcesPage() {
  const { courses } = usePublishedCourses();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get('category');
  const resolvedCat =
    initialCat === 'curriculum'
      ? 'Curriculum & Syllabus'
      : RESOURCES_CATEGORIES.includes(initialCat)
        ? initialCat
        : 'All';

  const [category, setCategory] = useState(resolvedCat);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const param = searchParams.get('category');
    if (param === 'curriculum') {
      setCategory('Curriculum & Syllabus');
    } else if (param && RESOURCES_CATEGORIES.includes(param)) {
      setCategory(param);
    }
  }, [searchParams]);

  const filteredResources = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RESOURCES_ITEMS.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (q) {
        const hay = `${item.title} ${item.desc} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [category, query]);

  const handleSelectCat = (nextCat) => {
    setCategory(nextCat);
    if (nextCat === 'All') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', nextCat);
    }
    setSearchParams(searchParams, { replace: true });
  };

  return (
    <Batch2Shell>
      <section className="b2-hero" aria-labelledby="res-hero-h">
        <div className="b2-wrap b2-hero-inner">
          <div>
            <span className="b2-eyebrow-pill">
              <span className="b2-eyebrow-dot" aria-hidden="true" />
              {RESOURCES_CONTENT.eyebrow}
            </span>
            <h1 id="res-hero-h">{RESOURCES_CONTENT.title}</h1>
            <p className="b2-hero-lead">{RESOURCES_CONTENT.lead}</p>
            <div className="b2-hero-actions">
              <a href="#resource-library" className="b2-btn b2-btn--hero-solid">
                Browse resources ↓
              </a>
              <Link
                to="/contact?subject=Programme+Documents+Request#apply"
                className="b2-btn b2-btn--hero-outline"
              >
                Request syllabus via advisor
              </Link>
            </div>
          </div>

          <aside className="b2-hero-card" aria-label="Resource library availability">
            <div className="b2-hero-card-label">Library Status</div>
            <div className="b2-hero-stat-grid">
              <div className="b2-hero-stat">
                <strong>{RESOURCES_ITEMS.filter((i) => i.statusType === 'live').length}</strong>
                <span>Live interactive guides</span>
              </div>
              <div className="b2-hero-stat">
                <strong>{courses.length}</strong>
                <span>Course syllabus pages</span>
              </div>
              <div className="b2-hero-stat">
                <strong>PDFs TBC</strong>
                <span>Honest file status</span>
              </div>
              <div className="b2-hero-stat">
                <strong>Free access</strong>
                <span>Public planning tools</span>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section id="resource-library" className="b2-section" aria-labelledby="res-lib-h">
        <div className="b2-wrap">
          <div className="b2-sec-head">
            <span className="b2-sec-eyebrow">Browse Resources</span>
            <h2 id="res-lib-h" className="b2-sec-title">
              Programme guides, checklists &amp; financial tools
            </h2>
          </div>

          <div className="b2-toolbar">
            <input
              type="search"
              className="b2-search-input"
              aria-label="Search guides and resources"
              placeholder="Search MBA guides, eligibility, fees, syllabus..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />

            <div className="b2-filter-pills" role="group" aria-label="Filter resources by category">
              {RESOURCES_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`b2-filter-pill${category === cat ? ' is-active' : ''}`}
                  aria-pressed={category === cat}
                  onClick={() => handleSelectCat(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {filteredResources.length === 0 ? (
            <div className="b2-card" role="status">
              <h3>No matching resources</h3>
              <p>Reset your search filter to inspect all guides and tools.</p>
              <div style={{ marginTop: 14 }}>
                <button
                  type="button"
                  className="b2-btn b2-btn--secondary b2-btn--sm"
                  onClick={() => {
                    setQuery('');
                    handleSelectCat('All');
                  }}
                >
                  Show all resources
                </button>
              </div>
            </div>
          ) : (
            <div className="b2-grid-2">
              {filteredResources.map((item) => (
                <article key={item.id} className="b2-card">
                  <div className="b2-uni-head">
                    <span className="b2-pill">{item.category}</span>
                    <span
                      className={`b2-pill ${
                        item.statusType === 'live' ? 'b2-pill--ok' : 'b2-pill--warn'
                      }`}
                    >
                      {item.availability}
                    </span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                  <div style={{ marginTop: 18 }}>
                    <Link
                      to={item.href}
                      className={`b2-btn b2-btn--sm ${
                        item.statusType === 'live' ? 'b2-btn--primary' : 'b2-btn--secondary'
                      }`}
                    >
                      {item.actionLabel} →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Direct Links to Course Curriculum Outlines */}
      <section className="b2-section b2-section--white" aria-labelledby="res-syl-h">
        <div className="b2-wrap">
          <div className="b2-sec-head">
            <span className="b2-sec-eyebrow">Individual Course Outlines</span>
            <h2 id="res-syl-h" className="b2-sec-title">
              Jump straight to a programme syllabus outline
            </h2>
            <p className="b2-sec-sub">
              Each course page includes semester structure, learning outcomes, practice status and
              admissions requirements.
            </p>
          </div>

          <div className="b2-grid-2">
            {courses.map((course) => (
              <Link
                key={course.id}
                to={`/courses/${course.slug}#roadmap`}
                className="b2-course-mini"
              >
                <span>
                  {course.title} · {course.university}
                </span>
                <span style={{ color: 'var(--b2-deep)', whiteSpace: 'nowrap' }}>
                  Open roadmap →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="b2-section" aria-labelledby="res-faq-h">
        <div className="b2-wrap">
          <div className="b2-sec-head">
            <span className="b2-sec-eyebrow">Questions</span>
            <h2 id="res-faq-h" className="b2-sec-title">
              Resource library FAQs
            </h2>
          </div>
          <FaqAccordionList items={RESOURCES_CONTENT.faqs} />
        </div>
      </section>
    </Batch2Shell>
  );
}

/* ==================== 5. /verify ==================== */
const CERT_ID_PATTERN = /^SP-[A-Z0-9-]{3,20}$/i;

export function VerifyCertificatePage() {
  const [certId, setCertId] = useState('');
  const [submittedId, setSubmittedId] = useState('');
  const [loading, setLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    const trimmed = certId.trim();
    setSubmittedId('');
    setLookupResult(null);
    if (!trimmed) {
      setError('Please enter a Certificate or Verification ID before checking.');
      return;
    }
    if (!CERT_ID_PATTERN.test(trimmed)) {
      setError(
        `Invalid Certificate ID format. ${VERIFY_CONTENT.acceptedFormatHint}.`
      );
      return;
    }
    setError('');
    setLoading(true);
    const normalizedId = trimmed.toUpperCase();
    setSubmittedId(normalizedId);
    const result = await verifyCertificateById(normalizedId);
    setLookupResult(result);
    setLoading(false);
  };

  return (
    <Batch2Shell>
      <section className="b2-hero" aria-labelledby="ver-hero-h">
        <div className="b2-wrap b2-hero-inner">
          <div>
            <span className="b2-eyebrow-pill">
              <span className="b2-eyebrow-dot" aria-hidden="true" />
              {VERIFY_CONTENT.eyebrow}
            </span>
            <h1 id="ver-hero-h">{VERIFY_CONTENT.title}</h1>
            <p className="b2-hero-lead">{VERIFY_CONTENT.lead}</p>
            <div className="b2-hero-actions">
              <a href="#verify-lookup" className="b2-btn b2-btn--hero-solid">
                Check Certificate ID format ↓
              </a>
              <Link to="/degree" className="b2-btn b2-btn--hero-outline">
                View degree validity overview
              </Link>
            </div>
          </div>

          <aside aria-label="Sample credential visual">
            <CertificateCard />
          </aside>
        </div>
      </section>

      {/* Verification Lookup Section */}
      <section id="verify-lookup" className="b2-section" aria-labelledby="ver-form-h">
        <div className="b2-wrap">
          <div className="b2-banner b2-banner--warn" role="note">
            <div>
              <strong>{VERIFY_CONTENT.serviceNoticeTitle}:</strong>{' '}
              {VERIFY_CONTENT.serviceNoticeBody}
            </div>
          </div>

          <div className="b2-verify-box">
            <span className="b2-sec-eyebrow">Credential Lookup (Format &amp; Status Check)</span>
            <h2 id="ver-form-h" className="b2-sec-title" style={{ fontSize: 26 }}>
              Enter Certificate Verification ID
            </h2>
            <p className="b2-sec-sub">{VERIFY_CONTENT.acceptedFormatHint}</p>

            <form onSubmit={handleSubmit} noValidate>
              <label
                htmlFor="verify-cert-id"
                style={{ display: 'block', marginTop: 18, fontSize: 13.5, fontWeight: 700 }}
              >
                Certificate / Verification ID
              </label>
              <div className="b2-verify-row">
                <input
                  id="verify-cert-id"
                  type="text"
                  placeholder="e.g. SP-0000 or SP-2026-1042"
                  value={certId}
                  onChange={(e) => {
                    setCertId(e.target.value);
                    if (error) setError('');
                  }}
                  aria-invalid={Boolean(error)}
                />
                <button type="submit" className="b2-btn b2-btn--primary" disabled={loading}>
                  {loading ? 'Checking Registry...' : 'Check Verification Status'}
                </button>
              </div>
            </form>

            {error && (
              <div className="b2-verify-result b2-verify-result--err" role="alert">
                {error}
              </div>
            )}

            {lookupResult && lookupResult.found && lookupResult.certificate && (
              <div className="b2-verify-result b2-verify-result--ok" role="status">
                <strong>
                  Verified Credential ({lookupResult.certificate.certificateCode}) — Status:{' '}
                  {String(lookupResult.certificate.status || 'valid').toUpperCase()}:
                </strong>{' '}
                Issued to <strong>{lookupResult.certificate.recipientName}</strong> for{' '}
                <strong>{lookupResult.certificate.courseTitle}</strong> (
                {lookupResult.certificate.issuingInstitution}) on{' '}
                {lookupResult.certificate.issuedDate}.
              </div>
            )}

            {lookupResult && !lookupResult.found && (
              <div
                className={`b2-verify-result ${
                  lookupResult.databaseReady
                    ? 'b2-verify-result--pending'
                    : 'b2-verify-result--err'
                }`}
                role={lookupResult.databaseReady ? 'status' : 'alert'}
              >
                {lookupResult.databaseReady ? (
                  <>
                    <strong>No Matching Certificate ({submittedId}):</strong>{' '}
                    {lookupResult.message} No fabricated certificate record is generated.
                  </>
                ) : (
                  <>
                    <strong>Verification Service Unavailable ({submittedId}):</strong>{' '}
                    {lookupResult.message} Live verification requires the PHP backend and MySQL
                    database to be online.
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Instructions & Process */}
      <section className="b2-section b2-section--white" aria-labelledby="ver-proc-h">
        <div className="b2-wrap">
          <div className="b2-grid-2" style={{ marginBottom: 36 }}>
            <article className="b2-card">
              <h3>Verification instructions</h3>
              <p style={{ marginTop: 8 }}>
                Locate the alphanumeric verification code printed at the bottom of the graduate&apos;s
                digital certificate or official academic transcript. Enter the full code including the{' '}
                <strong>SP-</strong> prefix.
              </p>
            </article>

            <article className="b2-card">
              <h3>Required information</h3>
              <ul className="b2-check-list" style={{ marginTop: 10 }}>
                {VERIFY_CONTENT.requiredInfo.map((info) => (
                  <li key={info}>
                    <span className="b2-check-dot" aria-hidden="true">
                      ✓
                    </span>
                    <span>{info}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>

          <div className="b2-sec-head">
            <span className="b2-sec-eyebrow">Workflow</span>
            <h2 id="ver-proc-h" className="b2-sec-title">
              How verification works now &amp; after PHP API integration
            </h2>
          </div>

          <div className="b2-grid-4">
            {VERIFY_CONTENT.processSteps.map((s) => (
              <article key={s.step} className="b2-card">
                <span className="b2-step-num">{s.step}</span>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="b2-section" aria-labelledby="ver-faq-h">
        <div className="b2-wrap">
          <div className="b2-sec-head">
            <span className="b2-sec-eyebrow">Questions</span>
            <h2 id="ver-faq-h" className="b2-sec-title">
              Verification FAQs
            </h2>
          </div>
          <FaqAccordionList items={VERIFY_CONTENT.faqs} />

          <div className="b2-cta-band" style={{ marginTop: 48 }}>
            <div>
              <h2>Need assistance verifying a credential?</h2>
              <p>
                Employers, credential agencies and institutions can reach our admissions desk for
                manual verification support.
              </p>
            </div>
            <Link
              to="/contact?subject=Certificate+Verification+Assistance#apply"
              className="b2-btn b2-btn--hero-solid"
            >
              Request verification support
            </Link>
          </div>
        </div>
      </section>
    </Batch2Shell>
  );
}
