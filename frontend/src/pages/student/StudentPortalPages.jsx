import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import PortalLayout from '../../components/portal/PortalLayout';
import { usePlatform } from '../../context/PlatformContext';
import {
  formatCurrencyAmount,
  getCountryConfig,
  listSupportedCountries,
} from '../../services/countryCurrencyService';
import {
  admissionsService,
  coursesService,
  documentsService,
  enrollmentsService,
  notificationsService,
  paymentsService,
  studentService,
} from '../../services/domainServices';

export const STUDENT_NAV_ITEMS = [
  { to: '/student', label: 'Dashboard', end: true },
  { to: '/student/profile', label: 'My Profile & Country' },
  { to: '/student/apply', label: 'New Application' },
  { to: '/student/applications', label: 'Application Tracking' },
  { to: '/student/payments', label: 'Course Payments' },
  { to: '/student/enrollments', label: 'My Enrollments' },
  { to: '/campus', label: 'Smart Campus →' },
];

const DEMO_DOC_TYPES = [
  'Degree Certificate & Transcript',
  'Government Photo ID',
  'Updated CV / Resume',
];

function statusLabel(status) {
  return String(status || '').replace(/_/g, ' ');
}

/* ---------- 1. Student Dashboard (Rule 5: Do NOT repeat fees unnecessarily) ---------- */
export function StudentDashboardPage() {
  const { user, refresh } = usePlatform();
  const completion = studentService.computeProfileCompletion(user);
  const applications = admissionsService.listStudentApplications(user.id);
  const enrollments = enrollmentsService.listStudentEnrollments(user.id);
  const notifications = notificationsService.listForUser(user.id);

  return (
    <PortalLayout
      title={`Welcome back, ${user.fullName}`}
      subtitle="Track your applications, complete your profile, and launch unlocked Smart Campus classrooms."
      navItems={STUDENT_NAV_ITEMS}
    >
      <div className="sp-grid-3" style={{ marginBottom: '24px' }}>
        <article className="sp-card-box">
          <span className="sp-badge-pill">Profile Completion</span>
          <div style={{ fontSize: '30px', fontWeight: 800, fontFamily: 'var(--sp-display)' }}>
            {completion.percent}%
          </div>
          <div className="sp-progress-bar" style={{ margin: '10px 0' }}>
            <span style={{ width: `${completion.percent}%` }} />
          </div>
          <p style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>
            {completion.missing.length === 0
              ? 'All academic & contact fields completed.'
              : `Missing: ${completion.missing.slice(0, 2).join(', ')}`}
          </p>
          <div className="sp-btn-row">
            <Link to="/student/profile" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm">
              Edit Profile
            </Link>
          </div>
        </article>

        <article className="sp-card-box">
          <span className="sp-badge-pill">Applications</span>
          <div style={{ fontSize: '30px', fontWeight: 800, fontFamily: 'var(--sp-display)' }}>
            {applications.length}
          </div>
          <p style={{ fontSize: '13px', color: 'var(--sp-muted)', marginTop: '6px' }}>
            {applications.filter((a) => ['approved', 'payment_pending'].includes(a.status)).length}{' '}
            payment ready · {applications.filter((a) => a.status === 'more_info_required').length}{' '}
            action needed
          </p>
          <div className="sp-btn-row">
            <Link to="/student/applications" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm">
              Track Status
            </Link>
            <Link to="/student/apply" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
              + Apply
            </Link>
          </div>
        </article>

        <article className="sp-card-box">
          <span className="sp-badge-pill">Active Enrollments</span>
          <div style={{ fontSize: '30px', fontWeight: 800, fontFamily: 'var(--sp-display)' }}>
            {enrollments.length}
          </div>
          <p style={{ fontSize: '13px', color: 'var(--sp-muted)', marginTop: '6px' }}>
            {enrollments.length > 0
              ? 'Smart Campus unlocked for confirmed programmes.'
              : 'Unlock Smart Campus after approval & demo payment.'}
          </p>
          <div className="sp-btn-row">
            <Link to="/campus" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
              Open Smart Campus →
            </Link>
          </div>
        </article>
      </div>

      <div className="sp-grid-2">
        <section className="sp-card-box">
          <h2 className="sp-h3">Enrolled Programmes</h2>
          {enrollments.length === 0 ? (
            <p style={{ color: 'var(--sp-muted)', fontSize: '14px' }}>
              No active enrollments yet. Submit an application to begin.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: '12px', marginTop: '12px' }}>
              {enrollments.map((enr) => (
                <div
                  key={enr.id}
                  style={{
                    padding: '14px',
                    borderRadius: '14px',
                    border: '1px solid var(--sp-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>{enr.courseTitle}</div>
                    <div style={{ fontSize: '12.5px', color: 'var(--sp-muted)' }}>
                      Enrollment: {enr.enrollmentNumber}
                    </div>
                  </div>
                  <Link
                    to={`/campus/course/${enr.courseSlug}`}
                    className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                  >
                    Launch Classroom
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="sp-card-box">
          <h2 className="sp-h3">Notifications</h2>
          {notifications.length === 0 ? (
            <p style={{ color: 'var(--sp-muted)', fontSize: '14px' }}>No notifications yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: '10px', marginTop: '12px' }}>
              {notifications.slice(0, 4).map((n) => (
                <div
                  key={n.id}
                  style={{
                    padding: '12px',
                    borderRadius: '12px',
                    background: n.read ? 'var(--sp-bg)' : 'var(--sp-chip)',
                    border: '1px solid var(--sp-border)',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '13.5px' }}>{n.title}</div>
                  <div style={{ fontSize: '13px', color: 'var(--sp-muted)', marginTop: '3px' }}>
                    {n.message}
                  </div>
                  {!n.read && (
                    <button
                      type="button"
                      className="sp-clear-link"
                      style={{ marginTop: '6px', padding: 0, fontSize: '12px', color: 'var(--sp-accent)', background: 'none', border: 0, cursor: 'pointer', fontWeight: 700 }}
                      onClick={() => {
                        notificationsService.markRead(n.id);
                        refresh();
                      }}
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </PortalLayout>
  );
}

/* ---------- 2. Student Profile & Country Selection ---------- */
export function StudentProfilePage() {
  const { user, refresh } = usePlatform();
  const countries = listSupportedCountries();
  const [form, setForm] = useState({
    fullName: user.fullName || '',
    phone: user.phone || '',
    city: user.city || '',
    countryCode: user.countryCode || 'IN',
    highestQualification: user.highestQualification || '',
    institution: user.institution || '',
    graduationYear: user.graduationYear || '',
    percentageOrGpa: user.percentageOrGpa || '',
    workExperienceYears: user.workExperienceYears || '',
  });
  const [savedBanner, setSavedBanner] = useState('');

  const completion = studentService.computeProfileCompletion({ ...user, ...form });
  const selectedCountry = getCountryConfig(form.countryCode);

  const handleSave = (event) => {
    event.preventDefault();
    studentService.updateProfile(user.id, form);
    refresh();
    setSavedBanner(
      `Profile updated. Active currency is now ${selectedCountry.name} (${selectedCountry.currency} ${selectedCountry.symbol}).`
    );
  };

  return (
    <PortalLayout
      title="Student Profile & Country Settings"
      subtitle="Update your country, contact details, and academic qualifications. Country controls currency formatting."
      navItems={STUDENT_NAV_ITEMS}
    >
      {savedBanner && (
        <div className="sp-notice-banner sp-notice-banner--ok" role="status">
          {savedBanner}
        </div>
      )}

      <div className="sp-card-box" style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div>
            <strong>Profile Completion: {completion.percent}%</strong>
            <div style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>
              {completion.missing.length > 0
                ? `Complete remaining fields: ${completion.missing.join(', ')}`
                : 'Profile ready for fast admission applications.'}
            </div>
          </div>
          <div style={{ width: '240px' }}>
            <div className="sp-progress-bar">
              <span style={{ width: `${completion.percent}%` }} />
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="sp-card-box" style={{ display: 'grid', gap: '16px' }}>
        <h2 className="sp-h3">Personal &amp; Market Region</h2>
        <div className="sp-grid-2">
          <div className="sp-field">
            <label htmlFor="prof-name">Full Name</label>
            <input
              id="prof-name"
              value={form.fullName}
              onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
            />
          </div>
          <div className="sp-field">
            <label htmlFor="prof-country">Country (Determines Tuition Currency)</label>
            <select
              id="prof-country"
              value={form.countryCode}
              onChange={(e) => setForm((p) => ({ ...p, countryCode: e.target.value }))}
            >
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} — {c.currency} ({c.symbol})
                </option>
              ))}
            </select>
          </div>
          <div className="sp-field">
            <label htmlFor="prof-phone">Phone</label>
            <input
              id="prof-phone"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            />
          </div>
          <div className="sp-field">
            <label htmlFor="prof-city">City</label>
            <input
              id="prof-city"
              value={form.city}
              onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
            />
          </div>
        </div>

        <h2 className="sp-h3" style={{ marginTop: '10px' }}>Academic Background</h2>
        <div className="sp-grid-2">
          <div className="sp-field">
            <label htmlFor="prof-qual">Highest Qualification</label>
            <input
              id="prof-qual"
              value={form.highestQualification}
              onChange={(e) => setForm((p) => ({ ...p, highestQualification: e.target.value }))}
            />
          </div>
          <div className="sp-field">
            <label htmlFor="prof-inst">University / Institution</label>
            <input
              id="prof-inst"
              value={form.institution}
              onChange={(e) => setForm((p) => ({ ...p, institution: e.target.value }))}
            />
          </div>
          <div className="sp-field">
            <label htmlFor="prof-year">Graduation Year</label>
            <input
              id="prof-year"
              value={form.graduationYear}
              onChange={(e) => setForm((p) => ({ ...p, graduationYear: e.target.value }))}
            />
          </div>
          <div className="sp-field">
            <label htmlFor="prof-score">Score / GPA</label>
            <input
              id="prof-score"
              value={form.percentageOrGpa}
              onChange={(e) => setForm((p) => ({ ...p, percentageOrGpa: e.target.value }))}
            />
          </div>
          <div className="sp-field">
            <label htmlFor="prof-exp">Work Experience (Years)</label>
            <input
              id="prof-exp"
              value={form.workExperienceYears}
              onChange={(e) => setForm((p) => ({ ...p, workExperienceYears: e.target.value }))}
            />
          </div>
        </div>

        <div className="sp-btn-row">
          <button type="submit" className="sp-p-btn sp-p-btn--primary">
            Save Profile &amp; Country
          </button>
        </div>
      </form>
    </PortalLayout>
  );
}

/* ---------- 3. Complete 6-Step Admission Workflow ---------- */
export function AdmissionApplicationPage() {
  const { user, refresh } = usePlatform();
  const [searchParams] = useSearchParams();
  const courses = coursesService.listCourses();
  const draftParam = searchParams.get('draft') || '';
  const courseParam = searchParams.get('course') || '';
  const initialDraft = draftParam
    ? admissionsService.getDraftForStudent(user?.id, draftParam)
    : null;
  const initialSlug =
    initialDraft?.courseSlug ||
    courses.find((c) => c.slug === courseParam)?.slug ||
    courses[0]?.slug ||
    '';

  const [draftId, setDraftId] = useState(initialDraft?.id || '');
  const [step, setStep] = useState(initialDraft?.currentStep || 1);
  const [courseSlug, setCourseSlug] = useState(initialSlug);

  useEffect(() => {
    if (draftParam) {
      const foundDraft = admissionsService.getDraftForStudent(user?.id, draftParam);
      if (foundDraft) {
        setDraftId(foundDraft.id);
        setCourseSlug(foundDraft.courseSlug);
        setStep(foundDraft.currentStep || 1);
        if (foundDraft.personal) setPersonal(foundDraft.personal);
        if (foundDraft.academic) setAcademic(foundDraft.academic);
        if (foundDraft.contact) setContact(foundDraft.contact);
        if (foundDraft.documents) setDocuments(foundDraft.documents);
        setDeclarationAccepted(Boolean(foundDraft.declarationAccepted));
        return;
      }
    }
    if (courseParam) {
      const match = coursesService.listCourses().find((c) => c.slug === courseParam);
      if (match) setCourseSlug(match.slug);
    }
  }, [draftParam, courseParam, user?.id]);
  const [personal, setPersonal] = useState(
    initialDraft?.personal || {
      fullName: user?.fullName || '',
      dateOfBirth: '1998-06-15',
      nationality: getCountryConfig(user?.countryCode || 'IN').name,
    }
  );
  const [academic, setAcademic] = useState(
    initialDraft?.academic || {
      highestQualification: user?.highestQualification || '',
      institution: user?.institution || '',
      graduationYear: user?.graduationYear || '',
      score: user?.percentageOrGpa || '',
      experienceYears: user?.workExperienceYears || '2',
    }
  );
  const [contact, setContact] = useState(
    initialDraft?.contact || {
      email: user?.email || '',
      phone: user?.phone || '',
      addressLine: user?.addressLine || '14 University Avenue',
      city: user?.city || '',
      postalCode: user?.postalCode || '400001',
      countryCode: user?.countryCode || 'IN',
    }
  );
  const [documents, setDocuments] = useState(initialDraft?.documents || []);
  const [declarationAccepted, setDeclarationAccepted] = useState(
    Boolean(initialDraft?.declarationAccepted)
  );
  const [previewDoc, setPreviewDoc] = useState(null);
  const [draftNotice, setDraftNotice] = useState('');
  const [error, setError] = useState('');
  const [submittedApp, setSubmittedApp] = useState(null);

  const selectedCourse = courses.find((c) => c.slug === courseSlug);

  const validateCurrentStep = () => {
    setError('');
    if (step === 1 && !courseSlug) {
      setError('Select a programme to apply.');
      return false;
    }
    if (step === 2 && (!personal.fullName.trim() || !personal.dateOfBirth)) {
      setError('Enter your full name and date of birth.');
      return false;
    }
    if (
      step === 3 &&
      (!academic.highestQualification.trim() || !academic.institution.trim() || !academic.score.trim())
    ) {
      setError('Enter your qualification, institution, and percentage/GPA.');
      return false;
    }
    if (step === 4 && (!contact.email.trim() || !contact.phone.trim() || !contact.city.trim())) {
      setError('Enter email, phone, and city.');
      return false;
    }
    if (step === 5 && documents.length === 0) {
      setError('Upload at least one sample qualification or ID document.');
      return false;
    }
    return true;
  };

  const handleSampleFileAdd = (docType, fileObj = null) => {
    const doc = documentsService.buildSampleDocument(docType, fileObj);
    setDocuments((prev) => [...prev, doc]);
    setPreviewDoc(doc);
    setError('');
  };

  const handleSaveDraft = () => {
    setError('');
    try {
      const saved = admissionsService.saveDraftApplication({
        draftId: draftId || undefined,
        studentId: user.id,
        courseSlug,
        currentStep: step,
        personal,
        academic,
        contact,
        documents,
        declarationAccepted,
      });
      setDraftId(saved.id);
      refresh();
      setDraftNotice(
        `Draft ${saved.referenceId} saved at Step ${step}. You can close and resume anytime under Application Tracking.`
      );
    } catch (err) {
      setError(err?.message || 'Unable to save draft.');
    }
  };

  const handleSubmit = () => {
    setError('');
    if (!declarationAccepted) {
      setError('Please confirm the Applicant Declaration before final submission.');
      return;
    }
    try {
      const record = admissionsService.submitApplication({
        draftId: draftId || undefined,
        studentId: user.id,
        courseSlug,
        personal,
        academic,
        contact,
        documents,
        declarationAccepted,
      });
      refresh();
      setDraftId('');
      setDraftNotice('');
      setSubmittedApp(record);
    } catch (err) {
      setError(err?.message || 'Unable to submit application.');
    }
  };

  const STEPS = [
    '1. Programme',
    '2. Personal',
    '3. Academic',
    '4. Contact & Address',
    '5. Documents',
    '6. Review & Declaration',
  ];

  return (
    <PortalLayout
      title="Admission Application"
      subtitle="Submit a multi-step programme application and upload sample documents for committee review."
      navItems={STUDENT_NAV_ITEMS}
    >
      {submittedApp ? (
        <section className="sp-card-box">
          <span className="sp-status-pill sp-status-pill--submitted">Submitted</span>
          <h2 className="sp-h2" style={{ marginTop: '12px' }}>
            Application Reference: {submittedApp.referenceId}
          </h2>
          <p style={{ color: 'var(--sp-muted)', lineHeight: 1.6 }}>
            Your application for <strong>{submittedApp.courseTitle}</strong> has been recorded for
            university admissions review. Track progress and review history under Application
            Tracking.
          </p>
          <div className="sp-btn-row">
            <Link to="/student/applications" className="sp-p-btn sp-p-btn--primary">
              View Application Tracking →
            </Link>
            <button
              type="button"
              className="sp-p-btn sp-p-btn--outline"
              onClick={() => {
                setSubmittedApp(null);
                setStep(1);
                setDocuments([]);
              }}
            >
              Apply for Another Programme
            </button>
          </div>
        </section>
      ) : (
        <section className="sp-card-box">
          <div className="sp-tabs" role="list" aria-label="Application steps">
            {STEPS.map((label, idx) => (
              <span
                key={label}
                className={`sp-tab-btn${step === idx + 1 ? ' is-active' : ''}`}
                style={{ cursor: 'default' }}
              >
                {label}
              </span>
            ))}
          </div>

          {error && (
            <div className="sp-notice-banner sp-notice-banner--err" role="alert">
              {error}
            </div>
          )}
          {draftNotice && (
            <div className="sp-notice-banner sp-notice-banner--ok" role="status">
              {draftNotice}
            </div>
          )}

          {step === 1 && (
            <div className="sp-field">
              <label htmlFor="app-course">Select Programme</label>
              <select
                id="app-course"
                value={courseSlug}
                onChange={(e) => setCourseSlug(e.target.value)}
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.title} — {c.university} ({c.months} months)
                  </option>
                ))}
              </select>
            </div>
          )}

          {step === 2 && (
            <div className="sp-grid-2">
              <div className="sp-field">
                <label htmlFor="app-fname">Full Name</label>
                <input
                  id="app-fname"
                  value={personal.fullName}
                  onChange={(e) => setPersonal((p) => ({ ...p, fullName: e.target.value }))}
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-dob">Date of Birth</label>
                <input
                  id="app-dob"
                  type="date"
                  value={personal.dateOfBirth}
                  onChange={(e) => setPersonal((p) => ({ ...p, dateOfBirth: e.target.value }))}
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-nat">Nationality</label>
                <input
                  id="app-nat"
                  value={personal.nationality}
                  onChange={(e) => setPersonal((p) => ({ ...p, nationality: e.target.value }))}
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="sp-grid-2">
              <div className="sp-field">
                <label htmlFor="app-qual">Highest Qualification</label>
                <input
                  id="app-qual"
                  placeholder="e.g. Bachelor of Engineering"
                  value={academic.highestQualification}
                  onChange={(e) =>
                    setAcademic((p) => ({ ...p, highestQualification: e.target.value }))
                  }
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-inst">Institution</label>
                <input
                  id="app-inst"
                  placeholder="e.g. Pune University"
                  value={academic.institution}
                  onChange={(e) => setAcademic((p) => ({ ...p, institution: e.target.value }))}
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-gyear">Graduation Year</label>
                <input
                  id="app-gyear"
                  value={academic.graduationYear}
                  onChange={(e) => setAcademic((p) => ({ ...p, graduationYear: e.target.value }))}
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-score">Aggregate Percentage / GPA</label>
                <input
                  id="app-score"
                  placeholder="e.g. 76% or 3.5 GPA"
                  value={academic.score}
                  onChange={(e) => setAcademic((p) => ({ ...p, score: e.target.value }))}
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="sp-grid-2">
              <div className="sp-field">
                <label htmlFor="app-email">Contact Email</label>
                <input
                  id="app-email"
                  type="email"
                  value={contact.email}
                  onChange={(e) => setContact((p) => ({ ...p, email: e.target.value }))}
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-phone">Mobile Phone</label>
                <input
                  id="app-phone"
                  value={contact.phone}
                  onChange={(e) => setContact((p) => ({ ...p, phone: e.target.value }))}
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-address">Street Address</label>
                <input
                  id="app-address"
                  value={contact.addressLine || ''}
                  onChange={(e) => setContact((p) => ({ ...p, addressLine: e.target.value }))}
                  placeholder="House / Street / Locality"
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-city">City</label>
                <input
                  id="app-city"
                  value={contact.city}
                  onChange={(e) => setContact((p) => ({ ...p, city: e.target.value }))}
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-postal">Postal / ZIP Code</label>
                <input
                  id="app-postal"
                  value={contact.postalCode || ''}
                  onChange={(e) => setContact((p) => ({ ...p, postalCode: e.target.value }))}
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-country">Country</label>
                <select
                  id="app-country"
                  value={contact.countryCode}
                  onChange={(e) => setContact((p) => ({ ...p, countryCode: e.target.value }))}
                >
                  {listSupportedCountries().map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.currency})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {step === 5 && (
            <div style={{ display: 'grid', gap: '16px' }}>
              <p style={{ color: 'var(--sp-muted)', fontSize: '14px' }}>
                Upload real local files or attach instant sample documents (stored only as demo metadata
                + preview in your browser).
              </p>
              <div className="sp-demo-btns">
                {DEMO_DOC_TYPES.map((docType) => (
                  <button
                    key={docType}
                    type="button"
                    className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                    onClick={() => handleSampleFileAdd(docType)}
                  >
                    + Attach Sample {docType}
                  </button>
                ))}
                <label className="sp-p-btn sp-p-btn--primary sp-p-btn--sm" style={{ cursor: 'pointer' }}>
                  <span>Choose Local File</span>
                  <input
                    type="file"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleSampleFileAdd('Uploaded Supporting Document', f);
                    }}
                  />
                </label>
              </div>

              {documents.length > 0 && (
                <div className="sp-grid-2">
                  <div style={{ display: 'grid', gap: '8px' }}>
                    {documents.map((doc) => (
                      <div
                        key={doc.id}
                        style={{
                          padding: '12px',
                          borderRadius: '12px',
                          border: '1px solid var(--sp-border)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '13.5px' }}>{doc.type}</div>
                          <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>
                            {doc.fileName} ({doc.fileSize})
                          </div>
                        </div>
                        <button
                          type="button"
                          className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                          onClick={() => setPreviewDoc(doc)}
                        >
                          Preview
                        </button>
                      </div>
                    ))}
                  </div>

                  {previewDoc && (
                    <div className="sp-card-box" style={{ background: 'var(--sp-bg)' }}>
                      <span className="sp-badge-pill">Document Preview</span>
                      <div style={{ fontWeight: 700 }}>{previewDoc.fileName}</div>
                      <p style={{ fontSize: '13.5px', color: 'var(--sp-muted)', marginTop: '8px' }}>
                        {previewDoc.previewText}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {step === 6 && (
            <div style={{ display: 'grid', gap: '12px' }}>
              <h2 className="sp-h3">Review Your Application</h2>
              <p>
                <strong>Programme:</strong> {selectedCourse?.title} ({selectedCourse?.university})
              </p>
              <p>
                <strong>Applicant:</strong> {personal.fullName} · DOB {personal.dateOfBirth}
              </p>
              <p>
                <strong>Academic:</strong> {academic.highestQualification} — {academic.institution} (
                {academic.score})
              </p>
              <p>
                <strong>Contact &amp; Address:</strong> {contact.email} · {contact.phone} ·{' '}
                {contact.addressLine ? `${contact.addressLine}, ` : ''}
                {contact.city} {contact.postalCode || ''} (
                {getCountryConfig(contact.countryCode).name})
              </p>
              <p>
                <strong>Uploaded Documents:</strong> {documents.map((d) => d.fileName).join(', ')}
              </p>
              <label
                htmlFor="app-declaration"
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  background: 'var(--sp-bg)',
                  border: '1px solid var(--sp-border)',
                  cursor: 'pointer',
                }}
              >
                <input
                  id="app-declaration"
                  type="checkbox"
                  style={{ width: 'auto', marginTop: '3px' }}
                  checked={declarationAccepted}
                  onChange={(e) => {
                    setDeclarationAccepted(e.target.checked);
                    setError('');
                  }}
                />
                <span style={{ fontSize: '13.5px', lineHeight: 1.5 }}>
                  <strong>Declaration:</strong> I declare that all personal, academic, and contact
                  details supplied above are accurate and that this submission records a Phase 1
                  university admission demonstration.
                </span>
              </label>
            </div>
          )}

          <div className="sp-btn-row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {step > 1 && (
                <button
                  type="button"
                  className="sp-p-btn sp-p-btn--outline"
                  onClick={() => setStep((s) => s - 1)}
                >
                  ← Back
                </button>
              )}
              <button
                type="button"
                className="sp-p-btn sp-p-btn--outline"
                onClick={handleSaveDraft}
              >
                Save Draft &amp; Continue Later
              </button>
            </div>

            {step < 6 ? (
              <button
                type="button"
                className="sp-p-btn sp-p-btn--primary"
                onClick={() => {
                  if (validateCurrentStep()) setStep((s) => s + 1);
                }}
              >
                Next Step →
              </button>
            ) : (
              <button
                type="button"
                className="sp-p-btn sp-p-btn--primary"
                onClick={handleSubmit}
              >
                Submit Application
              </button>
            )}
          </div>
        </section>
      )}
    </PortalLayout>
  );
}

/* ---------- 4. Application Tracking (Rule 5: Focus on status, NO fee clutter) ---------- */
function getApplicationProgressMeta(status, paid) {
  switch (status) {
    case 'draft':
      return { percent: 20, nextAction: 'Resume draft and submit declaration' };
    case 'submitted':
      return { percent: 40, nextAction: 'Awaiting initial admissions document check' };
    case 'under_review':
      return { percent: 55, nextAction: 'Faculty & admissions evaluation in progress' };
    case 'more_info_required':
      return { percent: 50, nextAction: 'Upload clearer transcript / supporting file' };
    case 'rejected':
      return { percent: 100, nextAction: 'Application closed — review remarks or apply to another track' };
    case 'approved':
      return paid
        ? { percent: 100, nextAction: 'Enter Smart Campus classroom' }
        : { percent: 78, nextAction: 'Complete demo tuition payment to unlock Smart Campus' };
    case 'payment_pending':
      return { percent: 82, nextAction: 'Complete demo tuition payment to confirm seat' };
    case 'enrolled':
      return { percent: 100, nextAction: 'Active enrollment — access modules in Smart Campus' };
    default:
      return { percent: 40, nextAction: 'Monitor review status' };
  }
}

export function ApplicationTrackingPage() {
  const { user, refresh } = usePlatform();
  const applications = admissionsService.listStudentApplications(user.id);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [notice, setNotice] = useState('');

  const handleReuploadSample = (app) => {
    const newDoc = documentsService.buildSampleDocument('Updated High-Resolution Transcript');
    admissionsService.resubmitDocuments(
      app.id,
      [...(app.documents || []), newDoc],
      'Applicant provided updated scan'
    );
    refresh();
    setNotice(`Updated documents uploaded for ${app.referenceId}. Status moved to Under Review.`);
  };

  const handleDemoApprove = (app) => {
    admissionsService.reviewApplication(
      app.id,
      'approved',
      'Phase 1 Demo Preview: Admissions offer approved. Ready for demo payment.'
    );
    refresh();
    setNotice(`${app.referenceId} moved to Approved for Phase 1 payment walkthrough.`);
  };

  return (
    <PortalLayout
      title="Application Tracking"
      subtitle="Monitor application references, status stages, required actions, and review history."
      navItems={STUDENT_NAV_ITEMS}
    >
      {notice && (
        <div className="sp-notice-banner sp-notice-banner--ok" role="status">
          {notice}
        </div>
      )}

      {applications.length === 0 ? (
        <div className="sp-card-box">
          <p>You have not submitted any admission applications yet.</p>
          <div className="sp-btn-row">
            <Link to="/student/apply" className="sp-p-btn sp-p-btn--primary">
              Start Your First Application
            </Link>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {applications.map((app) => {
            const paid = Boolean(paymentsService.getPaymentForApplication(app.id));
            const meta = getApplicationProgressMeta(app.status, paid);
            const canPay =
              (app.status === 'approved' || app.status === 'payment_pending') && !paid;
            const isEnrolled = app.status === 'enrolled' || (app.status === 'approved' && paid);
            return (
              <article key={app.id} className="sp-card-box">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '10px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--sp-muted)' }}>
                      {app.referenceId} · {app.status === 'draft' ? 'Saved' : 'Submitted'}{' '}
                      {new Date(app.submittedAt).toLocaleDateString()}
                    </div>
                    <h2 className="sp-h3" style={{ marginTop: '2px' }}>
                      {app.courseTitle}
                    </h2>
                  </div>
                  <span className={`sp-status-pill sp-status-pill--${app.status}`}>
                    {statusLabel(app.status)}
                  </span>
                </div>

                <div style={{ marginTop: '12px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      marginBottom: '6px',
                    }}
                  >
                    <span>Required Next Action: {meta.nextAction}</span>
                    <span>{meta.percent}%</span>
                  </div>
                  <div className="sp-progress-bar">
                    <span style={{ width: `${meta.percent}%` }} />
                  </div>
                </div>

                <p style={{ fontSize: '14px', color: 'var(--sp-muted)', marginTop: '10px' }}>
                  <strong>Latest Remark:</strong> {app.reviewNote}
                </p>

                {app.reviewHistory?.length > 0 && (
                  <div
                    style={{
                      marginTop: '10px',
                      padding: '10px 12px',
                      borderRadius: '12px',
                      background: 'var(--sp-bg)',
                      border: '1px solid var(--sp-border)',
                    }}
                  >
                    <div style={{ fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>
                      Review History
                    </div>
                    <div style={{ display: 'grid', gap: '4px', fontSize: '12.5px', color: 'var(--sp-muted)' }}>
                      {app.reviewHistory.map((ev, idx) => (
                        <div key={`${app.id}-hist-${idx}`}>
                          <strong>{ev.label}</strong> ({ev.actor},{' '}
                          {new Date(ev.timestamp).toLocaleDateString()}): {ev.note}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(app.documents || []).length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
                    {app.documents.map((doc) => (
                      <button
                        key={doc.id}
                        type="button"
                        className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                        onClick={() => setPreviewDoc(doc)}
                      >
                        Preview: {doc.fileName}
                      </button>
                    ))}
                  </div>
                )}

                <div className="sp-btn-row">
                  {app.status === 'draft' && (
                    <Link
                      to={`/student/apply?draft=${encodeURIComponent(app.id)}`}
                      className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                    >
                      Resume Draft →
                    </Link>
                  )}
                  {(app.status === 'submitted' || app.status === 'under_review') && (
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => handleDemoApprove(app)}
                    >
                      Phase 1 Demo: Simulate Admission Approval
                    </button>
                  )}
                  {canPay && (
                    <Link
                      to={`/student/payment/${app.id}`}
                      className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                    >
                      Proceed to Demo Payment →
                    </Link>
                  )}
                  {isEnrolled && (
                    <Link
                      to={`/campus/course/${app.courseSlug}`}
                      className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                    >
                      Enrolled · Open Smart Campus →
                    </Link>
                  )}
                  {app.status === 'more_info_required' && (
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                      onClick={() => handleReuploadSample(app)}
                    >
                      Upload Requested Sample Document
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {previewDoc && (
        <div
          className="sp-card-box"
          style={{ marginTop: '20px', background: 'var(--sp-chip)' }}
          role="region"
          aria-label="Document preview"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>{previewDoc.fileName}</strong>
            <button
              type="button"
              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
              onClick={() => setPreviewDoc(null)}
            >
              Close Preview
            </button>
          </div>
          <p style={{ marginTop: '8px', fontSize: '14px' }}>{previewDoc.previewText}</p>
        </div>
      )}
    </PortalLayout>
  );
}

/* ---------- 5. Course Payment Page & History ---------- */
function downloadReceiptTxt(payment, enrollment) {
  const lines = [
    'SKILLSPATH UNIVERSITY — DEMO PAYMENT RECEIPT',
    '================================================',
    `Transaction Ref : ${payment.transactionRef}`,
    `Status          : ${payment.status.toUpperCase()} (DEMO ONLY)`,
    `Date            : ${new Date(payment.paidAt).toLocaleString()}`,
    `Programme       : ${payment.courseTitle}`,
    `Currency Market : ${payment.countryCode} (${payment.currency})`,
    `Programme Fee   : ${formatCurrencyAmount(payment.baseFee, payment.countryCode)}`,
    `Discount        : -${formatCurrencyAmount(payment.discount, payment.countryCode)}`,
    `Amount Paid     : ${formatCurrencyAmount(payment.amountPaid, payment.countryCode)}`,
    `Payment Method  : ${payment.method}`,
    enrollment ? `Enrollment No.  : ${enrollment.enrollmentNumber}` : '',
    '',
    'Note: Simulated demonstration payment receipt. No real financial transaction occurred.',
  ].filter(Boolean);

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `skillspath-receipt-${payment.transactionRef}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function StudentPaymentsPage() {
  const { applicationId } = useParams();
  const navigate = useNavigate();
  const { user, refresh } = usePlatform();

  const applications = admissionsService.listStudentApplications(user.id);
  const approvedApps = applications.filter((a) =>
    ['approved', 'payment_pending'].includes(a.status)
  );
  const activeAppId = applicationId || approvedApps[0]?.id;

  const summary = activeAppId ? paymentsService.getSummaryForApplication(activeAppId) : null;
  const payments = paymentsService.listStudentPayments(user.id);

  const [method, setMethod] = useState('Demo UPI / Instant Transfer');
  const [paymentOutcome, setPaymentOutcome] = useState(null);

  const handlePay = (simulate) => {
    if (!summary?.application?.id) return;
    const res = paymentsService.processDemoPayment({
      applicationId: summary.application.id,
      method,
      simulate,
    });
    refresh();
    setPaymentOutcome(res);
  };

  return (
    <PortalLayout
      title="Course Payment & Receipts (Demo)"
      subtitle="Simulated course payment workflow showing localized pricing for your selected programme."
      navItems={STUDENT_NAV_ITEMS}
    >
      <div className="sp-notice-banner" role="note">
        <strong>Demo Payment Notice:</strong> This is a frontend simulation. No real banking, card
        numbers, CVVs, or live gateway requests are collected or transmitted.
      </div>

      {paymentOutcome && !paymentOutcome.ok && (
        <div className="sp-notice-banner sp-notice-banner--err" role="alert">
          Demo Payment Failed ({paymentOutcome.payment.transactionRef}). You can retry the payment
          below.
        </div>
      )}

      {paymentOutcome?.ok && (
        <div className="sp-notice-banner sp-notice-banner--ok" role="status">
          Payment Confirmed ({paymentOutcome.payment.transactionRef})! Enrollment{' '}
          <strong>{paymentOutcome.enrollment.enrollmentNumber}</strong> issued and Smart Campus is
          now unlocked.{' '}
          <Link
            to={`/campus/course/${paymentOutcome.enrollment.courseSlug}`}
            style={{ fontWeight: 700, color: 'var(--sp-ok-ink)' }}
          >
            Enter Classroom →
          </Link>
        </div>
      )}

      {approvedApps.length > 1 && (
        <div className="sp-tabs">
          {approvedApps.map((app) => (
            <button
              key={app.id}
              type="button"
              className={`sp-tab-btn${app.id === activeAppId ? ' is-active' : ''}`}
              onClick={() => navigate(`/student/payment/${app.id}`)}
            >
              {app.courseTitle}
            </button>
          ))}
        </div>
      )}

      {summary ? (
        <div className="sp-grid-2" style={{ marginBottom: '26px', alignItems: 'start' }}>
          <section className="sp-card-box">
            <span className="sp-badge-pill">Selected Programme Summary</span>
            <h2 className="sp-h2">{summary.course.title}</h2>
            <p style={{ color: 'var(--sp-muted)', fontSize: '14px', marginBottom: '16px' }}>
              Application {summary.application.referenceId} · Market: {summary.pricing.countryName} (
              {summary.pricing.currency})
            </p>

            <div style={{ display: 'grid', gap: '10px', fontSize: '14.5px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Programme Tuition Fee</span>
                <strong>{formatCurrencyAmount(summary.pricing.totalFee, summary.pricing.countryCode)}</strong>
              </div>
              {summary.pricing.discount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--sp-ok-ink)' }}>
                  <span>Merit / Demo Scholarship Discount</span>
                  <strong>-{formatCurrencyAmount(summary.pricing.discount, summary.pricing.countryCode)}</strong>
                </div>
              )}
              {summary.pricing.registrationCharge > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Configured Charges</span>
                  <strong>
                    {formatCurrencyAmount(summary.pricing.registrationCharge, summary.pricing.countryCode)}
                  </strong>
                </div>
              )}
              <hr style={{ border: 0, borderTop: '1px dashed var(--sp-border)' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px' }}>
                <strong>Final Payable Amount</strong>
                <strong style={{ color: 'var(--sp-accent)' }}>
                  {formatCurrencyAmount(summary.pricing.netPayable, summary.pricing.countryCode)}
                </strong>
              </div>
            </div>
          </section>

          <section className="sp-card-box">
            {summary.completedPayment ? (
              <div>
                <span className="sp-status-pill sp-status-pill--succeeded">Paid</span>
                <h3 className="sp-h3" style={{ marginTop: '10px' }}>
                  Payment Confirmed
                </h3>
                <p style={{ fontSize: '14px', color: 'var(--sp-muted)' }}>
                  Paid Amount:{' '}
                  <strong>
                    {formatCurrencyAmount(
                      summary.completedPayment.amountPaid,
                      summary.completedPayment.countryCode
                    )}
                  </strong>
                  <br />
                  Transaction Ref: <strong>{summary.completedPayment.transactionRef}</strong>
                  <br />
                  {summary.enrollment && (
                    <>
                      Enrollment No.: <strong>{summary.enrollment.enrollmentNumber}</strong>
                    </>
                  )}
                </p>
                <div className="sp-btn-row">
                  <button
                    type="button"
                    className="sp-p-btn sp-p-btn--outline"
                    onClick={() => downloadReceiptTxt(summary.completedPayment, summary.enrollment)}
                  >
                    Download Sample Receipt
                  </button>
                  <Link
                    to={`/campus/course/${summary.course.slug}`}
                    className="sp-p-btn sp-p-btn--primary"
                  >
                    Open Smart Campus →
                  </Link>
                </div>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '14px' }}>
                <h3 className="sp-h3">Select Demo Payment Method</h3>
                {[
                  'Demo UPI / Instant Transfer',
                  'Demo Debit / Credit Card (Simulated)',
                  'Demo Education Financing Plan',
                ].map((m) => (
                  <label
                    key={m}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '12px',
                      border: '1.5px solid var(--sp-border)',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="radio"
                      name="demo-pay-method"
                      style={{ width: 'auto' }}
                      checked={method === m}
                      onChange={() => setMethod(m)}
                    />
                    <span style={{ fontSize: '14px', fontWeight: 600 }}>{m}</span>
                  </label>
                ))}

                <div className="sp-btn-row">
                  <button
                    type="button"
                    className="sp-p-btn sp-p-btn--primary"
                    onClick={() => handlePay('success')}
                  >
                    Complete Demo Payment
                  </button>
                  <button
                    type="button"
                    className="sp-p-btn sp-p-btn--outline"
                    onClick={() => handlePay('failure')}
                  >
                    Simulate Payment Failure
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="sp-card-box" style={{ marginBottom: '24px' }}>
          <p>
            No approved application awaiting payment. Submit or review your applications under{' '}
            <Link to="/student/applications" style={{ color: 'var(--sp-accent)', fontWeight: 700 }}>
              Application Tracking
            </Link>
            .
          </p>
        </div>
      )}

      <section className="sp-card-box">
        <h2 className="sp-h3" style={{ marginBottom: '12px' }}>
          Payment History
        </h2>
        {payments.length === 0 ? (
          <p style={{ color: 'var(--sp-muted)', fontSize: '14px' }}>No transactions yet.</p>
        ) : (
          <div className="sp-table-wrap">
            <table className="sp-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Programme</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Receipt</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((pay) => (
                  <tr key={pay.id}>
                    <td style={{ fontWeight: 700 }}>{pay.transactionRef}</td>
                    <td>{pay.courseTitle}</td>
                    <td>{formatCurrencyAmount(pay.amountPaid, pay.countryCode)}</td>
                    <td>
                      <span className={`sp-status-pill sp-status-pill--${pay.status}`}>
                        {pay.status}
                      </span>
                    </td>
                    <td>
                      {pay.status === 'succeeded' ? (
                        <button
                          type="button"
                          className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                          onClick={() => downloadReceiptTxt(pay, null)}
                        >
                          Download
                        </button>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </PortalLayout>
  );
}

/* ---------- 6. Student Enrollments ---------- */
export function StudentEnrollmentsPage() {
  const { user } = usePlatform();
  const enrollments = enrollmentsService.listStudentEnrollments(user.id);

  return (
    <PortalLayout
      title="My Enrollments"
      subtitle="Verified enrollment confirmations for approved and paid programmes."
      navItems={STUDENT_NAV_ITEMS}
    >
      {enrollments.length === 0 ? (
        <div className="sp-card-box">
          <p>No active enrollments found. Complete admission approval and demo payment first.</p>
        </div>
      ) : (
        <div className="sp-grid-2">
          {enrollments.map((enr) => {
            const unlocked = enrollmentsService.isCourseUnlockedForStudent(user.id, enr.courseSlug);
            return (
              <article key={enr.id} className="sp-card-box">
                <span className={`sp-status-pill sp-status-pill--${enr.status}`}>{enr.status}</span>
                <h2 className="sp-h3" style={{ marginTop: '10px' }}>
                  {enr.courseTitle}
                </h2>
                <p style={{ fontSize: '14px', color: 'var(--sp-muted)' }}>
                  Enrollment Number: <strong>{enr.enrollmentNumber}</strong>
                  <br />
                  Enrolled On: {new Date(enr.enrolledAt).toLocaleDateString()}
                </p>
                <div className="sp-btn-row">
                  {unlocked ? (
                    <Link
                      to={`/campus/course/${enr.courseSlug}`}
                      className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                    >
                      Enter Smart Campus →
                    </Link>
                  ) : (
                    <span className="sp-status-pill sp-status-pill--suspended">
                      Learning access locked
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </PortalLayout>
  );
}
