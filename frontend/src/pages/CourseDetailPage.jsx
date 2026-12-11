import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import CourseCompareModal from '../components/programs/CourseCompareModal';
import { InnerPageBanner, OrangeCtaStrip } from '../components/InnerPageParts';
import NotFoundPage from './NotFoundPage';
import { usePlatform } from '../context/PlatformContext';
import { submitLead } from '../api/leads';
import { formatCurrencyAmount } from '../services/countryCurrencyService';
import { getFeeListNotice } from '../data/fees.config';
import { coursesService } from '../services/domainServices';
import { useCourseActions } from '../hooks/useCourseActions';
import { PROGRAMS, getCourseByParam } from '../data/programs';
import { getCourseLandingData } from '../data/courseDetailsContent';
import '../styles/innerPages.css';

export default function CourseDetailPage() {
  const { courseId } = useParams();
  const { countryCode } = usePlatform();

  const program = useMemo(
    () => coursesService.getCourseBySlugOrId(courseId) || getCourseByParam(courseId),
    [courseId]
  );

  const content = useMemo(() => getCourseLandingData(program), [program]);

  const {
    compareIds,
    isWishlisted,
    isCompared,
    toggleWishlist,
    toggleCompare,
    removeCompare,
    clearCompare,
  } = useCourseActions();

  const [openSems, setOpenSems] = useState(() => ({ 0: true }));
  const [openFaq, setOpenFaq] = useState(0);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  // Quick enquiry form state inside Sticky Enrol Card (MySQL POST /api/leads.php)
  const [enqName, setEnqName] = useState('');
  const [enqEmail, setEnqEmail] = useState('');
  const [enqPhone, setEnqPhone] = useState('');
  const [studyMode, setStudyMode] = useState('Online');
  const [enqConsent, setEnqConsent] = useState(false);
  const [enqErrors, setEnqErrors] = useState({});
  const [enqSubmitted, setEnqSubmitted] = useState(false);
  const [enqSubmitting, setEnqSubmitting] = useState(false);
  const [enqApiError, setEnqApiError] = useState('');
  const [enqReferenceId, setEnqReferenceId] = useState('');

  useEffect(() => {
    setOpenSems({ 0: true });
    setOpenFaq(0);
    setEnqSubmitted(false);
    setEnqErrors({});
    setEnqApiError('');
    setEnqReferenceId('');
    if (program) {
      setStudyMode(program.hybrid ? 'Hybrid' : 'Online');
    }
  }, [program]);

  if (!program || !content) {
    return <NotFoundPage />;
  }

  const pricing = coursesService.getCoursePriceForCountry(program, countryCode);
  const roadmap = content.roadmap || [];
  const anySemClosed = roadmap.some((_, idx) => !openSems[idx]);

  const toggleAllSemesters = () => {
    if (anySemClosed) {
      const next = {};
      roadmap.forEach((_, idx) => {
        next[idx] = true;
      });
      setOpenSems(next);
    } else {
      setOpenSems({});
    }
  };

  const similarCourses = useMemo(() => {
    const others = PROGRAMS.filter((item) => item.id !== program.id);
    const sameField = others.filter((item) => item.field === program.field);
    const sameLevel = others.filter(
      (item) => item.field !== program.field && item.level === program.level
    );
    return [...sameField, ...sameLevel, ...others]
      .filter((item, index, arr) => arr.findIndex((x) => x.id === item.id) === index)
      .slice(0, 3);
  }, [program]);

  const compareCourses = useMemo(
    () =>
      compareIds
        .map((id) => PROGRAMS.find((item) => item.id === id))
        .filter(Boolean),
    [compareIds]
  );

  const wishlisted = isWishlisted(program.id);
  const compared = isCompared(program.id);

  const handleEnquirySubmit = async (e) => {
    e.preventDefault();
    if (enqSubmitting) return;

    const errs = {};
    if (enqName.trim().length < 2) {
      errs.name = 'Please enter your full name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(enqEmail.trim())) {
      errs.email = 'Please enter a valid email address.';
    }
    if (enqPhone.replace(/\D/g, '').length < 7) {
      errs.phone = 'Please enter a valid phone number (min 7 digits).';
    }
    if (!enqConsent) {
      errs.consent = 'Please tick the consent box to continue.';
    }

    setEnqErrors(errs);
    setEnqApiError('');
    if (Object.keys(errs).length > 0) return;

    setEnqSubmitting(true);
    try {
      const response = await submitLead({
        fullName: enqName.trim(),
        email: enqEmail.trim(),
        phone: enqPhone.trim(),
        countryCode,
        programmeSlug: program.slug,
        programme: program.title,
        studyMode,
        consent: enqConsent,
        source: 'course_detail_enquiry',
      });
      setEnqReferenceId(response.referenceId || '');
      setEnqSubmitted(true);
    } catch (err) {
      setEnqApiError(
        err?.message || 'Unable to submit your enquiry right now. Please try again shortly.'
      );
    } finally {
      setEnqSubmitting(false);
    }
  };

  const handleEnquiryReset = () => {
    setEnqName('');
    setEnqEmail('');
    setEnqPhone('');
    setStudyMode(program.hybrid ? 'Hybrid' : 'Online');
    setEnqConsent(false);
    setEnqErrors({});
    setEnqApiError('');
    setEnqReferenceId('');
    setEnqSubmitted(false);
  };

  return (
    <div className="sp-shell sp-ip-root">
      <Header alwaysSolid />

      <main id="main-content" className="sp-ip-enter">
        <InnerPageBanner
          headingId="detail-banner-heading"
          breadcrumbs={[
            { label: 'Our Programs', to: '/courses' },
            { label: program.title },
          ]}
          title={program.title}
          lead={content.heroLead}
          primaryCta={{
            label: 'Apply Now',
            to: `/apply?course=${encodeURIComponent(program.slug)}`,
          }}
          secondaryCta={{
            label: 'Request Syllabus & Info',
            href: '#final-cta',
          }}
        />

        {/* Section 1 (White): Split Course Content + Sticky Enrol Card */}
        <section className="sp-ip-sec sp-ip-sec--white" aria-labelledby="overview-heading">
          <div className="sp-ip-container sp-ip-detail-layout">
            {/* Left Column: Overview, Advantages, Curriculum Accordion, Outcomes & FAQs */}
            <div style={{ display: 'grid', gap: 44 }}>
              {/* Programme Overview */}
              <div>
                <span className="sp-ip-eyebrow">{content.discover.eyebrow}</span>
                <h2 id="overview-heading" className="sp-ip-h2">
                  {content.discover.title}
                </h2>
                <p className="sp-ip-sub" style={{ marginBottom: 14 }}>
                  {content.discover.lead}
                </p>
                {content.discover.whyStudy && (
                  <p style={{ margin: '0 0 18px', color: 'var(--sp-ip-muted)', lineHeight: 1.65 }}>
                    {content.discover.whyStudy}
                  </p>
                )}

                <div className="sp-ip-grid-2" style={{ marginBottom: 18 }}>
                  <article className="sp-ip-card sp-ip-card--tint">
                    <span className="sp-ip-tag sp-ip-tag--purple">Who this suits</span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                      {content.discover.suits.map((tag) => (
                        <span key={tag} className="sp-ip-tag sp-ip-tag--green">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </article>

                  <article className="sp-ip-card sp-ip-card--tint">
                    <span className="sp-ip-tag sp-ip-tag--orange">Academic Figures</span>
                    <p style={{ margin: '12px 0 6px', fontSize: 14.5, color: 'var(--sp-ip-ink)' }}>
                      Placement rate &amp; average salary hike:{' '}
                      <span className="sp-ip-placeholder-val">[PLACEHOLDER]</span>
                    </p>
                    <p style={{ margin: 0, fontSize: 13, color: 'var(--sp-ip-muted)' }}>
                      {content.discover.note}
                    </p>
                  </article>
                </div>
              </div>

              {/* Learning Advantage Grid */}
              <div>
                <span className="sp-ip-eyebrow">Learning Advantage</span>
                <h2 className="sp-ip-h2" style={{ marginBottom: 18 }}>
                  How this programme supports working professionals
                </h2>
                <div className="sp-ip-grid-2">
                  {content.advantages.map((adv) => (
                    <article key={adv.title} className="sp-ip-card">
                      <h3 style={{ margin: '0 0 8px', fontSize: '1.1rem', fontWeight: 800 }}>
                        {adv.title}
                      </h3>
                      <p style={{ margin: 0, fontSize: 14, color: 'var(--sp-ip-muted)', lineHeight: 1.6 }}>
                        {adv.desc}
                      </p>
                    </article>
                  ))}
                </div>
              </div>

              {/* Curriculum Accordion */}
              <div id="curriculum-section">
                <div className="sp-ip-sec-head" style={{ marginBottom: 20 }}>
                  <div>
                    <span className="sp-ip-eyebrow">Academic Roadmap</span>
                    <h2 className="sp-ip-h2">Curriculum by semester</h2>
                    <p className="sp-ip-sub">{content.semesterSummary}</p>
                  </div>
                  <button
                    type="button"
                    className="sp-ip-btn sp-ip-btn--outline sp-ip-btn--sm"
                    onClick={toggleAllSemesters}
                  >
                    <span>{anySemClosed ? 'Expand all semesters' : 'Collapse all semesters'}</span>
                    <span className="sp-ip-arrow" aria-hidden="true">
                      →
                    </span>
                  </button>
                </div>

                <div className="sp-ip-accordion">
                  {roadmap.map((sem, idx) => {
                    const isOpen = Boolean(openSems[idx]);
                    return (
                      <div key={sem.sem} className={`sp-ip-acc-item${isOpen ? ' is-open' : ''}`}>
                        <button
                          type="button"
                          className="sp-ip-acc-trigger"
                          aria-expanded={isOpen}
                          onClick={() =>
                            setOpenSems((prev) => ({ ...prev, [idx]: !prev[idx] }))
                          }
                        >
                          <span>
                            <strong style={{ color: 'var(--sp-ip-purple)', marginRight: 10 }}>
                              {sem.sem}
                            </strong>
                            {sem.title}
                          </span>
                          <span aria-hidden="true" style={{ fontSize: 20, color: 'var(--sp-ip-purple)' }}>
                            {isOpen ? '−' : '+'}
                          </span>
                        </button>

                        <div className="sp-ip-acc-panel">
                          <div className="sp-ip-acc-body">
                            <div className="sp-ip-acc-inner" style={{ display: 'grid', gap: 14 }}>
                              {sem.subjects.map((subj) => (
                                <div
                                  key={subj.code}
                                  style={{
                                    padding: '12px 14px',
                                    borderRadius: 14,
                                    background: 'var(--sp-ip-lavender)',
                                    border: '1px solid var(--sp-ip-border)',
                                  }}
                                >
                                  <strong style={{ color: 'var(--sp-ip-ink)', display: 'block', marginBottom: 4 }}>
                                    {subj.code} · {subj.title}
                                  </strong>
                                  <p style={{ margin: '0 0 6px', fontSize: 13.5 }}>{subj.explores}</p>
                                  <p style={{ margin: 0, fontSize: 13, color: 'var(--sp-ip-purple-dark)' }}>
                                    <strong>Outcome:</strong> {subj.learn}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Skills & Career Pathways */}
              <div>
                <span className="sp-ip-eyebrow">Outcomes &amp; Careers</span>
                <h2 className="sp-ip-h2">Skills built and indicative career roles</h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
                  {(content.skillsDeveloped || []).map((skill) => (
                    <span key={skill} className="sp-ip-tag sp-ip-tag--purple">
                      {skill}
                    </span>
                  ))}
                </div>

                <div className="sp-ip-grid-2">
                  {(content.careers || []).map((career) => (
                    <article key={career.title} className="sp-ip-card">
                      <h3 style={{ margin: '0 0 6px', fontSize: '1.1rem', fontWeight: 800 }}>
                        {career.title}
                      </h3>
                      <p style={{ margin: '0 0 10px', fontSize: 14, color: 'var(--sp-ip-muted)' }}>
                        {career.desc}
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {(career.skills || []).map((tag) => (
                          <span key={tag} className="sp-ip-tag sp-ip-tag--green">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              </div>

              {/* Programme Info & FAQs */}
              <div>
                <span className="sp-ip-eyebrow">Eligibility &amp; FAQs</span>
                <h2 className="sp-ip-h2" style={{ marginBottom: 16 }}>
                  Admission requirements &amp; common questions
                </h2>
                <div className="sp-ip-card sp-ip-card--tint" style={{ marginBottom: 20 }}>
                  <p style={{ margin: '0 0 8px', fontSize: 14.5 }}>
                    <strong>Eligibility:</strong> {content.programmeInfo?.eligibility}
                  </p>
                  <p style={{ margin: '0 0 8px', fontSize: 14.5 }}>
                    <strong>Assessment:</strong> {content.programmeInfo?.assessmentMethod}
                  </p>
                  <p style={{ margin: 0, fontSize: 14.5 }}>
                    <strong>Credential:</strong> {content.programmeInfo?.certificationInfo}
                  </p>
                </div>

                <div className="sp-ip-accordion">
                  {(content.faqs || []).map((faq, idx) => {
                    const isOpen = openFaq === idx;
                    return (
                      <div key={faq.q} className={`sp-ip-acc-item${isOpen ? ' is-open' : ''}`}>
                        <button
                          type="button"
                          className="sp-ip-acc-trigger"
                          aria-expanded={isOpen}
                          onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                        >
                          <span>{faq.q}</span>
                          <span aria-hidden="true" style={{ fontSize: 20, color: 'var(--sp-ip-purple)' }}>
                            {isOpen ? '−' : '+'}
                          </span>
                        </button>
                        <div className="sp-ip-acc-panel">
                          <div className="sp-ip-acc-body">
                            <div className="sp-ip-acc-inner">{faq.a}</div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Sticky Enrol Card + Real PHP/MySQL Enquiry Form */}
            <aside id="final-cta" className="sp-ip-sticky-enrol" aria-label="Sticky Enrol Card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="sp-ip-tag sp-ip-tag--purple">{program.degree}</span>
                <span className="sp-ip-tag sp-ip-tag--green">
                  {program.hybrid ? 'Hybrid Option' : '100% Online'}
                </span>
              </div>

              <h2 style={{ margin: '14px 0 4px', fontSize: '1.25rem', fontWeight: 800 }}>
                Enrol in {program.title}
              </h2>
              <p style={{ margin: 0, fontSize: 13.5, color: 'var(--sp-ip-muted)' }}>
                {program.university}
              </p>

              <ul className="sp-ip-spec-list">
                <li>
                  <span>Duration</span>
                  <strong>{program.months} months</strong>
                </li>
                <li>
                  <span>Specialization</span>
                  <strong>{program.field}</strong>
                </li>
                <li>
                  <span>Next Intake</span>
                  <strong>{content.nextIntake}</strong>
                </li>
                <li>
                  <span>Total Fee</span>
                  <strong>{formatCurrencyAmount(pricing.totalFee, countryCode)}</strong>
                </li>
                <li>
                  <span>0% Monthly EMI</span>
                  <strong>{formatCurrencyAmount(pricing.monthlyEmi, countryCode)} / mo</strong>
                </li>
              </ul>

              <p style={{ margin: '0 0 14px', fontSize: 12.5, color: 'var(--sp-ip-muted)' }}>
                {getFeeListNotice(pricing.currency)}
              </p>

              <div style={{ display: 'grid', gap: 10, marginBottom: 18 }}>
                <Link
                  to={`/apply?course=${encodeURIComponent(program.slug)}`}
                  className="sp-ip-btn sp-ip-btn--primary"
                  style={{ width: '100%' }}
                >
                  <span>Apply Now</span>
                  <span className="sp-ip-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    className={`sp-ip-icon-btn${wishlisted ? ' is-active' : ''}`}
                    onClick={() => toggleWishlist(program.id)}
                  >
                    {wishlisted ? 'Saved' : 'Save Course'}
                  </button>
                  <button
                    type="button"
                    className={`sp-ip-icon-btn${compared ? ' is-active' : ''}`}
                    onClick={() => toggleCompare(program.id)}
                  >
                    {compared ? 'Comparing' : 'Compare'}
                  </button>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--sp-ip-border)', paddingTop: 16 }}>
                <h3 style={{ margin: '0 0 10px', fontSize: '1rem', fontWeight: 800 }}>
                  Request programme information
                </h3>

                {!enqSubmitted ? (
                  <form className="sp-ip-form-grid" onSubmit={handleEnquirySubmit} noValidate>
                    <div>
                      <label htmlFor="cd-enq-name" className="sp-ip-label">
                        Full Name
                      </label>
                      <input
                        id="cd-enq-name"
                        type="text"
                        className={`sp-ip-input${enqErrors.name ? ' is-invalid' : ''}`}
                        value={enqName}
                        onChange={(e) => {
                          setEnqName(e.target.value);
                          if (enqErrors.name) setEnqErrors((p) => ({ ...p, name: '' }));
                        }}
                        placeholder="Your full name"
                      />
                      {enqErrors.name && <div className="sp-ip-err">{enqErrors.name}</div>}
                    </div>

                    <div>
                      <label htmlFor="cd-enq-email" className="sp-ip-label">
                        Email Address
                      </label>
                      <input
                        id="cd-enq-email"
                        type="email"
                        className={`sp-ip-input${enqErrors.email ? ' is-invalid' : ''}`}
                        value={enqEmail}
                        onChange={(e) => {
                          setEnqEmail(e.target.value);
                          if (enqErrors.email) setEnqErrors((p) => ({ ...p, email: '' }));
                        }}
                        placeholder="you@example.com"
                      />
                      {enqErrors.email && <div className="sp-ip-err">{enqErrors.email}</div>}
                    </div>

                    <div>
                      <label htmlFor="cd-enq-phone" className="sp-ip-label">
                        Phone Number
                      </label>
                      <input
                        id="cd-enq-phone"
                        type="tel"
                        className={`sp-ip-input${enqErrors.phone ? ' is-invalid' : ''}`}
                        value={enqPhone}
                        onChange={(e) => {
                          setEnqPhone(e.target.value);
                          if (enqErrors.phone) setEnqErrors((p) => ({ ...p, phone: '' }));
                        }}
                        placeholder="+91 98765 43210"
                      />
                      {enqErrors.phone && <div className="sp-ip-err">{enqErrors.phone}</div>}
                    </div>

                    <div style={{ display: 'flex', gap: 14, fontSize: 13.5, fontWeight: 600 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <input
                          type="radio"
                          name="cd-study-mode"
                          value="Online"
                          checked={studyMode === 'Online'}
                          onChange={() => setStudyMode('Online')}
                        />
                        <span>Online</span>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <input
                          type="radio"
                          name="cd-study-mode"
                          value="Hybrid"
                          checked={studyMode === 'Hybrid'}
                          onChange={() => setStudyMode('Hybrid')}
                        />
                        <span>Hybrid</span>
                      </label>
                    </div>

                    <div>
                      <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12.5, color: 'var(--sp-ip-muted)' }}>
                        <input
                          type="checkbox"
                          checked={enqConsent}
                          onChange={(e) => {
                            setEnqConsent(e.target.checked);
                            if (enqErrors.consent) setEnqErrors((p) => ({ ...p, consent: '' }));
                          }}
                        />
                        <span>
                          I consent to receive programme details and admissions schedule updates.
                        </span>
                      </label>
                      {enqErrors.consent && <div className="sp-ip-err">{enqErrors.consent}</div>}
                    </div>

                    {enqApiError && (
                      <div className="sp-ip-alert sp-ip-alert--err" role="alert">
                        {enqApiError}
                      </div>
                    )}

                    <button
                      type="submit"
                      className="sp-ip-btn sp-ip-btn--dark"
                      style={{ width: '100%' }}
                      disabled={enqSubmitting}
                    >
                      <span>{enqSubmitting ? 'Submitting enquiry...' : 'Request programme info'}</span>
                      <span className="sp-ip-arrow" aria-hidden="true">
                        →
                      </span>
                    </button>
                  </form>
                ) : (
                  <div className="cd-enq-success sp-ip-alert sp-ip-alert--ok" role="status">
                    <strong style={{ display: 'block', marginBottom: 6 }}>Enquiry submitted</strong>
                    <p style={{ margin: '0 0 12px', fontSize: 13.5 }}>
                      Reference ID: <strong>{enqReferenceId || 'Recorded'}</strong>. An admissions
                      advisor will follow up shortly.
                    </p>
                    <button
                      type="button"
                      className="sp-ip-btn sp-ip-btn--outline sp-ip-btn--sm"
                      onClick={handleEnquiryReset}
                    >
                      <span>Send another enquiry</span>
                      <span className="sp-ip-arrow" aria-hidden="true">
                        →
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </aside>
          </div>

          {compareCourses.length > 0 && (
            <div className="sp-ip-compare-tray" role="region" aria-label="Course comparison bar">
              <div>
                <strong>{compareCourses.length}/3 selected for comparison:</strong>{' '}
                <span>{compareCourses.map((c) => c.title).join(' · ')}</span>
              </div>
              <button
                type="button"
                className="sp-ip-btn sp-ip-btn--light sp-ip-btn--sm"
                onClick={() => setIsCompareOpen(true)}
              >
                <span>Open comparison</span>
                <span className="sp-ip-arrow" aria-hidden="true">
                  →
                </span>
              </button>
            </div>
          )}
        </section>

        {/* Section 2 (Lavender): Similar Programmes */}
        {similarCourses.length > 0 && (
          <section className="sp-ip-sec sp-ip-sec--lavender" aria-labelledby="similar-heading">
            <div className="sp-ip-container">
              <div className="sp-ip-sec-head">
                <div>
                  <span className="sp-ip-eyebrow">Related Programmes</span>
                  <h2 id="similar-heading" className="sp-ip-h2">
                    Similar courses to explore
                  </h2>
                  <p className="sp-ip-sub">
                    Other {program.field} and {program.level} tracks in our sample catalogue.
                  </p>
                </div>
                <Link to="/courses" className="sp-ip-btn sp-ip-btn--outline">
                  <span>All programmes</span>
                  <span className="sp-ip-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </div>

              <div className="sp-ip-grid-3">
                {similarCourses.map((item) => {
                  const p = coursesService.getCoursePriceForCountry(item, countryCode);
                  return (
                    <article key={item.id} className="sp-ip-card sp-ip-course-card">
                      <div>
                        <span className="sp-ip-tag sp-ip-tag--purple">{item.level}</span>
                        <h3 className="sp-ip-course-title">
                          <Link to={`/courses/${item.slug}`}>{item.title}</Link>
                        </h3>
                        <p style={{ margin: '0 0 10px', fontSize: 13.5, color: 'var(--sp-ip-muted)' }}>
                          {item.university} · {item.months} months
                        </p>
                      </div>
                      <div className="sp-ip-course-footer">
                        <span className="sp-ip-fee-val">
                          {formatCurrencyAmount(p.totalFee, countryCode)}
                        </span>
                        <Link
                          to={`/courses/${item.slug}`}
                          className="sp-ip-btn sp-ip-btn--primary sp-ip-btn--sm"
                        >
                          <span>View Details</span>
                          <span className="sp-ip-arrow" aria-hidden="true">
                            →
                          </span>
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        <OrangeCtaStrip
          title={`Start your ${program.title} application today`}
          subtitle="Create a free learner account to submit transcripts or speak directly with admissions."
          primaryCta={{
            label: 'Apply Now',
            to: `/apply?course=${encodeURIComponent(program.slug)}`,
          }}
          secondaryCta={{ label: 'Contact admissions', to: '/contact' }}
        />
      </main>

      <Footer variant="navy" />

      <CourseCompareModal
        isOpen={isCompareOpen}
        courses={compareCourses}
        onClose={() => setIsCompareOpen(false)}
        onRemove={removeCompare}
        onClearAll={() => {
          clearCompare();
          setIsCompareOpen(false);
        }}
      />
    </div>
  );
}
