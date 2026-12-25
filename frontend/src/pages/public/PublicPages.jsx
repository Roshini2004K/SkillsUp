import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import AdmissionsSection from '../../components/AdmissionsSection';
import FacultyCard from '../../components/FacultyCard';
import FeeCalculator from '../../components/FeeCalculator';
import FaqHelpCenter from './FaqHelpCenter';
import AlumniExperiencePage from './AlumniExperiencePage';
import { usePlatform } from '../../context/PlatformContext';
import { FACULTY_HEADER, FACULTY_PROFILES } from '../../data/faculty';
import { CALCULATOR_CONFIG, FEES_FOOTNOTE } from '../../data/fees';
import { PROGRAMS } from '../../data/programs';
import { getFeeListNotice } from '../../data/fees.config';
import { getCourseLandingData } from '../../data/courseDetailsContent';
import { formatCurrencyAmount, listSupportedCountries } from '../../services/countryCurrencyService';
import { coursesService, usePublishedCourses } from '../../services/domainServices';
import '../../styles/portalPages.css';

function PublicShell({ children }) {
  return (
    <div className="sp-shell">
      <Header alwaysSolid />
      <main id="main-content" className="sp-pub-page">
        <div className="sp-wrap-1180">{children}</div>
      </main>
      <Footer variant="navy" />
    </div>
  );
}

const TERMS_SECTIONS = [
  {
    title: '1. Website Usage (Draft Preview)',
    body: 'This site provides public programme discovery, fee estimators, and sample academic outlines for SkillsPath. Access is intended for lawful informational browsing and prospective student enquiries.',
  },
  {
    title: '2. Programme Information',
    body: 'Course descriptions, semester outlines, partner institution names and intake windows shown on this preview site remain subject to academic board review and formal partner university confirmation.',
  },
  {
    title: '3. Application Information',
    body: 'Submitting an enquiry preview or using browser-persisted demo steps does not constitute a binding offer of admission or confirmed university seat until backend PHP/MySQL workflows and official institutional approval are connected.',
  },
  {
    title: '4. Fees & Payments',
    body: 'Published market tuition schedules across 9 currencies and 0% EMI calculations are illustrative sample figures. Refunds, scholarship grants and official payment gateways are subject to final partner policies awaiting confirmation.',
  },
  {
    title: '5. Intellectual Property',
    body: 'Platform UI layouts, curriculum outlines, illustrations and original editorial text remain the property of their respective owners (formal institutional licensing notices awaiting owner confirmation).',
  },
  {
    title: '6. User Responsibilities',
    body: 'Visitors and prospective applicants are expected to supply accurate enquiry details and avoid uploading sensitive financial or government records on preview forms prior to production backend integration.',
  },
  {
    title: '7. Limitation of Liability',
    body: 'Because several university, scholarship, syllabus and credential verification services are labelled sample or pending confirmation, information is provided as-is without implied statutory or employment guarantees.',
  },
  {
    title: '8. Contact Information',
    body: 'For clarifications regarding these draft terms prior to formal legal review, please reach the admissions desk via our Contact page (/contact).',
  },
];

const PRIVACY_SECTIONS = [
  {
    title: '1. Information Collected',
    body: 'When using public enquiry preview forms, you may enter a full name, email address, phone number, preferred study mode and country selection. No real credit card or banking credentials are requested anywhere on the public website.',
  },
  {
    title: '2. Purpose of Collection',
    body: 'Form inputs exist to demonstrate field validation and prepare structured course enquiries for prospective applicants seeking programme, eligibility, fee or syllabus guidance.',
  },
  {
    title: '3. Data Usage',
    body: 'During this frontend preview phase, no enquiry message is transmitted to remote backend servers, external CRMs or third-party marketing brokers.',
  },
  {
    title: '4. Data Storage',
    body: 'Draft enquiries, selected market country, course wishlist/compare items and preview receipts remain solely inside your local browser (localStorage and sessionStorage) until the PHP REST API and MySQL database are connected.',
  },
  {
    title: '5. Third-Party Services',
    body: 'External requests are limited to Google Fonts typography assets. Unverified social/messaging links (such as pending WhatsApp advisor numbers) are disabled rather than routed to third-party endpoints.',
  },
  {
    title: '6. Cookies & Browser Storage',
    body: 'Browser storage keys preserve UI convenience (such as saved course compare trays, active currency preference and in-progress form drafts). Clearing browser storage removes all preview entries immediately.',
  },
  {
    title: '7. User Rights (Draft Notice)',
    body: 'Once production PHP backend storage is introduced, formal data access, correction and deletion rights applicable to your region will be published here following legal and owner review.',
  },
  {
    title: '8. Contact Information',
    body: 'Questions about privacy handling or data removal in this demonstration environment may be directed through /contact. Official legal entity & privacy contact details await owner confirmation.',
  },
];

/* 2. /eligibility */
export function EligibilityPublicPage() {
  const { courses: publishedCourses, metadata: catalogMeta } = usePublishedCourses();
  const [filterLevel, setFilterLevel] = useState('All');
  const [filterField, setFilterField] = useState('All');

  const qualificationOptions = ['All', ...catalogMeta.qualifications];
  const fieldOptions = ['All', ...catalogMeta.fields];

  const visibleCourses = publishedCourses.filter((c) => {
    const qual = c.degree || c.level;
    if (filterLevel !== 'All' && qual !== filterLevel) return false;
    if (filterField !== 'All' && c.field !== filterField) return false;
    return true;
  });

  return (
    <PublicShell>
      <div className="sp-pub-hero">
        <span className="sp-badge-pill">Programme Eligibility (Sample / Demo)</span>
        <h1 className="sp-h1">Programme-specific eligibility criteria</h1>
        <p className="sp-lead">
          Review degree backgrounds, experience preferences, and required documents across all{' '}
          {publishedCourses.length} published programmes spanning {catalogMeta.fields.length}{' '}
          academic fields and {catalogMeta.qualifications.length} qualification levels.
        </p>
        <div className="sp-btn-row">
          <Link to="/apply" className="sp-p-btn sp-p-btn--primary">
            Apply Now →
          </Link>
          <Link to="/admissions" className="sp-p-btn sp-p-btn--outline">
            Admissions Guide
          </Link>
        </div>
      </div>

      <div
        className="sp-notice-banner"
        style={{ marginBottom: 22, background: '#fffbeb', borderColor: '#fde68a', color: '#78350f' }}
        role="note"
      >
        <strong>Sample / Demo Eligibility Criteria:</strong> Indicative minimum qualifications,
        document checklists, and experience rules shown below are Sample / Demo records pending
        formal partner university confirmation.
      </div>

      <div className="sp-btn-row" style={{ marginTop: 0, marginBottom: 14, flexWrap: 'wrap' }} role="group" aria-label="Filter eligibility by qualification level">
        {qualificationOptions.map((lvl) => (
          <button
            key={lvl}
            type="button"
            className={`sp-p-btn ${filterLevel === lvl ? 'sp-p-btn--primary' : 'sp-p-btn--outline'}`}
            aria-pressed={filterLevel === lvl}
            onClick={() => setFilterLevel(lvl)}
          >
            {lvl === 'All' ? `All ${publishedCourses.length} Programmes` : lvl}
          </button>
        ))}
      </div>

      <div className="sp-field" style={{ maxWidth: 360, marginBottom: 22 }}>
        <label htmlFor="eligibility-field-filter">Filter by Academic Field</label>
        <select
          id="eligibility-field-filter"
          value={filterField}
          onChange={(e) => setFilterField(e.target.value)}
        >
          {fieldOptions.map((field) => (
            <option key={field} value={field}>
              {field === 'All' ? `All Academic Fields (${catalogMeta.fields.length})` : field}
            </option>
          ))}
        </select>
      </div>

      <div className="sp-grid-2">
        {visibleCourses.map((course) => {
          const detail = getCourseLandingData(course);
          return (
            <article key={course.slug || course.id} className="sp-card-box">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                <span className="sp-badge-pill" style={{ marginBottom: 0 }}>
                  {course.degree || course.level} · {course.months} mo
                </span>
                <span className="sp-badge-pill" style={{ marginBottom: 0, background: 'var(--sp-warn-bg)', color: 'var(--sp-warn-ink)' }}>
                  Sample / Demo
                </span>
              </div>
              <h2 className="sp-h3">{course.title}</h2>
              <p style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--sp-accent-dark)', marginBottom: 8 }}>
                {course.university} · {course.field} · {course.hybrid ? 'Online & Hybrid' : '100% Online'}
              </p>
              <p style={{ color: 'var(--sp-muted)', lineHeight: 1.6, marginBottom: 10 }}>
                <strong>Eligibility:</strong> {detail.enrolment.eligibility}
              </p>
              <p style={{ color: 'var(--sp-muted)', lineHeight: 1.55, fontSize: 13.5, marginBottom: 14 }}>
                <strong>Required Documents:</strong> {detail.enrolment.requiredDocuments}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
                <Link
                  to={`/courses/${course.slug}#eligibility-section`}
                  style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--sp-accent)', textDecoration: 'none' }}
                >
                  Inspect full requirements &amp; curriculum →
                </Link>
                <Link
                  to={`/admissions?course=${encodeURIComponent(course.slug)}`}
                  style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--sp-accent-dark)', textDecoration: 'none' }}
                >
                  Admission &amp; Intake Details →
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </PublicShell>
  );
}

/* 3. /fees */
export function FeesPublicPage() {
  const navigate = useNavigate();
  const { countryCode, setGuestCountry, user } = usePlatform();
  const { courses: publishedCourses } = usePublishedCourses();
  const [selectedSlug, setSelectedSlug] = useState('');
  const selectedCourse =
    publishedCourses.find((c) => c.slug === selectedSlug) || publishedCourses[0] || PROGRAMS[0];
  const pricing = coursesService.getCoursePriceForCountry(selectedCourse, countryCode);
  const [calcFee, setCalcFee] = useState(pricing.totalFee);
  const [calcTenure, setCalcTenure] = useState(selectedCourse?.months || 12);
  const countries = listSupportedCountries();

  useEffect(() => {
    setCalcFee(pricing.totalFee);
  }, [pricing.totalFee]);

  return (
    <PublicShell>
      <div className="sp-pub-hero">
        <span className="sp-badge-pill">Tuition &amp; Regional Pricing (Sample / Demo)</span>
        <h1 className="sp-h1">Fees and country-based pricing</h1>
        <p className="sp-lead">
          Each supported market uses its dedicated static Sample / Demo tuition schedule across all{' '}
          {publishedCourses.length} published programmes—never converted via live exchange-rate
          estimates. Select your market below to preview regional fees.
        </p>
        {!user && (
          <div style={{ marginTop: '18px', maxWidth: '320px' }}>
            <div className="sp-field">
              <label htmlFor="fees-country-select">Active Market / Country</label>
              <select
                id="fees-country-select"
                value={countryCode}
                onChange={(e) => setGuestCountry(e.target.value)}
              >
                {countries.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.currency} {c.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="sp-grid-2" style={{ alignItems: 'start' }}>
        <div className="sp-table-wrap">
          <table className="sp-table">
            <thead>
              <tr>
                <th>Programme</th>
                <th>Duration</th>
                <th>Total Fee ({pricing.currency})</th>
                <th>Monthly (0% EMI)</th>
              </tr>
            </thead>
            <tbody>
              {publishedCourses.map((course) => {
                const p = coursesService.getCoursePriceForCountry(course, countryCode);
                const active = course.slug === selectedCourse?.slug;
                return (
                  <tr
                    key={course.slug || course.id}
                    onClick={() => {
                      setSelectedSlug(course.slug);
                      setCalcTenure(course.months);
                    }}
                    style={{
                      cursor: 'pointer',
                      background: active ? 'var(--sp-chip)' : undefined,
                    }}
                  >
                    <td style={{ fontWeight: 700 }}>{course.title}</td>
                    <td>{course.months} mo</td>
                    <td style={{ fontWeight: 700 }}>
                      {formatCurrencyAmount(p.totalFee, countryCode)}
                    </td>
                    <td>{formatCurrencyAmount(p.monthlyEmi, countryCode)}/mo</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p style={{ padding: '12px 16px', fontSize: '12.5px', color: 'var(--sp-muted)' }}>
            {getFeeListNotice(pricing.currency)} {FEES_FOOTNOTE} Notice: Scholarship percentages and financing partner terms remain
            subject to institutional confirmation; see{' '}
            <Link to="/scholarships" style={{ color: 'var(--sp-accent)', fontWeight: 700 }}>
              Scholarships &amp; Aid
            </Link>
            .
          </p>
        </div>

        <FeeCalculator
          fee={calcFee}
          tenure={CALCULATOR_CONFIG.tenures.includes(calcTenure) ? calcTenure : 12}
          onFeeChange={setCalcFee}
          onTenureChange={setCalcTenure}
          onCtaClick={() => navigate('/scholarships')}
        />
      </div>
    </PublicShell>
  );
}

/* 4. /faq */
export function FaqPublicPage() {
  return <FaqHelpCenter />;
}

/* 5. /stories */
export function StoriesPublicPage() {
  return <AlumniExperiencePage />;
}

/* 6. /faculty-info */
export function FacultyPublicPage() {
  return (
    <PublicShell>
      <div className="sp-pub-hero">
        <span className="sp-badge-pill">{FACULTY_HEADER.eyebrow}</span>
        <h1 className="sp-h1">{FACULTY_HEADER.title}</h1>
        <p className="sp-lead">{FACULTY_HEADER.subtitle}</p>
      </div>

      <div
        className="sp-notice-banner"
        style={{ marginBottom: 24, background: '#fffbeb', borderColor: '#fde68a', color: '#78350f' }}
        role="note"
      >
        <strong>Awaiting Institutional Confirmation:</strong> {FACULTY_HEADER.sampleNote} Individual
        course detail pages display open &ldquo;Profile pending&rdquo; cards until real university
        faculty rosters are supplied.
      </div>

      <div className="ls-faculty-grid">
        {FACULTY_PROFILES.map((member, idx) => (
          <FacultyCard key={member.id} member={member} index={idx} />
        ))}
      </div>
    </PublicShell>
  );
}

/* 7. /terms & /privacy */
export function TermsPage() {
  return (
    <PublicShell>
      <div className="sp-pub-hero">
        <span className="sp-badge-pill">Legal Draft · Pending Owner Review</span>
        <h1 className="sp-h1">Terms and Conditions</h1>
        <p className="sp-lead">
          Draft platform terms governing public browsing, sample programme outlines, enquiry previews
          and local demonstration workflows on SkillsPath. Official legal entity details and final
          arbitration terms require owner and legal counsel approval.
        </p>
      </div>

      <div
        className="sp-notice-banner"
        style={{ marginBottom: 24, background: '#fffbeb', borderColor: '#fde68a', color: '#78350f' }}
        role="note"
      >
        <strong>Not Legally Reviewed Yet:</strong> Placeholder notice awaiting formal legal entity
        name, registered office address, governing jurisdiction and institutional refund approval.
      </div>

      <div className="sp-grid-2">
        {TERMS_SECTIONS.map((sec) => (
          <article key={sec.title} className="sp-card-box">
            <h2 className="sp-h3">{sec.title}</h2>
            <p style={{ color: 'var(--sp-muted)', lineHeight: 1.65 }}>{sec.body}</p>
          </article>
        ))}
      </div>
    </PublicShell>
  );
}

export function PrivacyPage() {
  return (
    <PublicShell>
      <div className="sp-pub-hero">
        <span className="sp-badge-pill">Privacy Draft · Pending Legal Review</span>
        <h1 className="sp-h1">Privacy Policy</h1>
        <p className="sp-lead">
          Explains how preview form inputs, browser storage preferences and enquiry records are
          handled in the current SkillsPath frontend build prior to PHP/MySQL integration.
        </p>
      </div>

      <div
        className="sp-notice-banner"
        style={{ marginBottom: 24, background: '#fffbeb', borderColor: '#fde68a', color: '#78350f' }}
        role="note"
      >
        <strong>Pending Legal &amp; Owner Approval:</strong> Data controller corporate identity,
        statutory compliance registrations and designated privacy officer contact details are
        withheld rather than invented until supplied by the project owner.
      </div>

      <div className="sp-grid-2">
        {PRIVACY_SECTIONS.map((sec) => (
          <article key={sec.title} className="sp-card-box">
            <h2 className="sp-h3">{sec.title}</h2>
            <p style={{ color: 'var(--sp-muted)', lineHeight: 1.65 }}>{sec.body}</p>
          </article>
        ))}
      </div>
    </PublicShell>
  );
}
