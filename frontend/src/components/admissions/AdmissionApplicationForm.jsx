import { useEffect, useRef, useState } from 'react';
import { submitLead } from '../../api/leads';
import { ADMISSION_COUNTRIES } from '../../data/admissionsPageData';
import { usePublishedCourses } from '../../services/domainServices';
import { AdmissionIcon } from './AdmissionIcons';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INITIAL_VALUES = {
  fullName: '',
  email: '',
  country: 'IN',
  dialCode: '+91',
  mobile: '',
  programme: '',
  qualification: '',
  message: '',
  consent: false,
};

function validateFormValues(values) {
  const errors = {};
  const trimmedName = values.fullName.trim();
  const trimmedEmail = values.email.trim();
  const trimmedMobile = values.mobile.trim();
  const mobileDigits = trimmedMobile.replace(/\D/g, '');
  const combinedDigits = `${values.dialCode}${trimmedMobile}`.replace(/\D/g, '');
  const trimmedQual = values.qualification.trim();

  if (!trimmedName || trimmedName.length < 2) {
    errors.fullName = 'Please enter your full name.';
  }
  if (!EMAIL_RE.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!values.country) {
    errors.country = 'Please select your country.';
  }
  if (mobileDigits.length < 7) {
    errors.mobile = 'Please enter a valid mobile number.';
  } else if (combinedDigits.length > 15) {
    errors.mobile = 'Mobile number including country code must be 15 digits or fewer.';
  }
  if (!values.programme) {
    errors.programme = 'Please select a programme.';
  }
  if (!trimmedQual) {
    errors.qualification = 'Please enter your highest educational qualification.';
  }
  if (!values.consent) {
    errors.consent = 'Consent is required before submitting your enquiry.';
  }

  return errors;
}

export default function AdmissionApplicationForm({ selectedProgramme, onProgrammeChange }) {
  const { courses: publishedCourses } = usePublishedCourses();
  const [values, setValues] = useState({
    ...INITIAL_VALUES,
    programme: selectedProgramme || '',
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // 'idle' | 'submitting' | 'success' | 'error'
  const [submitError, setSubmitError] = useState('');
  const [receipt, setReceipt] = useState(null);
  const inFlightRef = useRef(false);

  // Sync external programme selection from Section 2
  useEffect(() => {
    setValues((prev) => ({ ...prev, programme: selectedProgramme || '' }));
    if (status === 'success') {
      setStatus('idle');
      setReceipt(null);
    }
  }, [selectedProgramme]); // eslint-disable-line react-hooks/exhaustive-deps

  const clearFieldError = (field) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleCountryChange = (event) => {
    const nextCountry = event.target.value;
    const match = ADMISSION_COUNTRIES.find((c) => c.code === nextCountry);
    setValues((prev) => ({
      ...prev,
      country: nextCountry,
      dialCode: match ? match.dialCode : prev.dialCode,
    }));
    clearFieldError('country');
    if (status === 'error') {
      setStatus('idle');
      setSubmitError('');
    }
  };

  const handleFieldChange = (field) => (event) => {
    const nextVal = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setValues((prev) => ({ ...prev, [field]: nextVal }));
    clearFieldError(field);

    if (field === 'programme' && onProgrammeChange) {
      onProgrammeChange(nextVal);
    }
    if (status === 'error') {
      setStatus('idle');
      setSubmitError('');
    }
  };

  const performSubmit = async () => {
    if (inFlightRef.current || status === 'submitting') return;

    const validationErrors = validateFormValues(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    inFlightRef.current = true;
    setStatus('submitting');
    setSubmitError('');

    try {
      const matchedCourse = publishedCourses.find(
        (c) => c.slug === values.programme || c.title === values.programme
      );
      const response = await submitLead({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        countryCode: values.country,
        phone: `${values.dialCode} ${values.mobile.trim()}`,
        programme: matchedCourse ? matchedCourse.title : values.programme,
        programmeSlug: matchedCourse ? matchedCourse.slug : '',
        qualification: values.qualification.trim(),
        message: values.message.trim(),
        studyMode: matchedCourse?.hybrid ? 'Hybrid' : 'Online',
        source: 'admissions_page',
        consent: true,
      });
      setReceipt(response);
      setStatus('success');
      setErrors({});
    } catch (err) {
      setStatus('error');
      setSubmitError(
        err?.message || 'We could not submit your enquiry right now. Please try again.'
      );
    } finally {
      inFlightRef.current = false;
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    performSubmit();
  };

  return (
    <section
      id="enquiry-form"
      className="sh-adm-enq-section"
      aria-labelledby="enquiry-form-heading"
    >
      <div className="sh-adm-enq-bg" aria-hidden="true">
        <div className="sh-adm-enq-ripples">
          <span className="sh-adm-enq-ripple sh-adm-enq-ripple--1" />
          <span className="sh-adm-enq-ripple sh-adm-enq-ripple--2" />
          <span className="sh-adm-enq-ripple sh-adm-enq-ripple--3" />
        </div>

        <span className="sh-adm-enq-bubble sh-adm-enq-bubble--1" />
        <span className="sh-adm-enq-bubble sh-adm-enq-bubble--2" />
        <span className="sh-adm-enq-bubble sh-adm-enq-bubble--3" />
        <span className="sh-adm-enq-bubble sh-adm-enq-bubble--4" />
      </div>

      <div className="sh-adm-enq-container">
        <div className="sh-adm-enq-layout">
          <div className="sh-adm-enq-left">
            <span className="sh-adm-pill sh-adm-enq-pill">Quick Admission Enquiry</span>
            <h2 id="enquiry-form-heading" className="sh-adm-enq-title">
              Let Us Help You Get Started
            </h2>
            <p className="sh-adm-enq-lead">
              Not ready to submit a full application? Send us your enquiry and request guidance
              about available programmes and admission requirements.
            </p>

            <ol className="sh-adm-enq-steps">
              <li className="sh-adm-enq-step">
                <span className="sh-adm-enq-step__num" aria-hidden="true">01</span>
                <div className="sh-adm-enq-step__body">
                  <strong>Share your details</strong>
                  <span>Tell us your preferred programme and academic background.</span>
                </div>
              </li>
              <li className="sh-adm-enq-step">
                <span className="sh-adm-enq-step__num" aria-hidden="true">02</span>
                <div className="sh-adm-enq-step__body">
                  <strong>Advisor guidance</strong>
                  <span>Our admissions team reviews your enquiry and clarifies eligibility.</span>
                </div>
              </li>
              <li className="sh-adm-enq-step">
                <span className="sh-adm-enq-step__num" aria-hidden="true">03</span>
                <div className="sh-adm-enq-step__body">
                  <strong>Apply when ready</strong>
                  <span>Proceed to a formal application once you have all answers.</span>
                </div>
              </li>
            </ol>
          </div>

          <div className="sh-adm-enq-card">
          {status === 'success' && receipt ? (
            <div className="sh-adm-success-box" role="status" aria-live="polite">
              <div className="sh-adm-success-head">
                <AdmissionIcon name="check_circle" />
                <h3>Enquiry Received</h3>
              </div>
              <p className="sh-adm-fee-card__desc" style={{ color: 'var(--adm-on-surface)' }}>
                Thank you. Your admission enquiry has been recorded (this is not an official
                admission confirmation), and our team will contact you with guidance.
              </p>
              {receipt.referenceId && (
                <div className="sh-adm-success-ref">Reference ID: {receipt.referenceId}</div>
              )}
            </div>
          ) : (
            <form className="sh-adm-form-grid" onSubmit={handleSubmit} noValidate>
              <div>
                <label htmlFor="mvp-name" className="sh-adm-label">
                  Full Name <span className="sh-adm-req">*</span>
                </label>
                <input
                  id="mvp-name"
                  name="fullName"
                  type="text"
                  required
                  placeholder="Enter your full name"
                  value={values.fullName}
                  onChange={handleFieldChange('fullName')}
                  aria-invalid={Boolean(errors.fullName)}
                  aria-describedby={errors.fullName ? 'err-name' : undefined}
                  className={`sh-adm-input${errors.fullName ? ' is-invalid' : ''}`}
                />
                {errors.fullName && (
                  <p id="err-name" className="sh-adm-field-err" role="alert">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="mvp-email" className="sh-adm-label">
                  Email Address <span className="sh-adm-req">*</span>
                </label>
                <input
                  id="mvp-email"
                  name="email"
                  type="email"
                  required
                  placeholder="name@domain.com"
                  value={values.email}
                  onChange={handleFieldChange('email')}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'err-email' : undefined}
                  className={`sh-adm-input${errors.email ? ' is-invalid' : ''}`}
                />
                {errors.email && (
                  <p id="err-email" className="sh-adm-field-err" role="alert">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="mvp-country" className="sh-adm-label">
                  Country <span className="sh-adm-req">*</span>
                </label>
                <select
                  id="mvp-country"
                  name="country"
                  required
                  value={values.country}
                  onChange={handleCountryChange}
                  aria-invalid={Boolean(errors.country)}
                  className={`sh-adm-select${errors.country ? ' is-invalid' : ''}`}
                >
                  {ADMISSION_COUNTRIES.map((country) => (
                    <option key={country.code} value={country.code}>
                      {country.label}
                    </option>
                  ))}
                </select>
                {errors.country && (
                  <p className="sh-adm-field-err" role="alert">
                    {errors.country}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="mvp-mobile" className="sh-adm-label">
                  Mobile Number <span className="sh-adm-req">*</span>
                </label>
                <div className="sh-adm-phone-row">
                  <select
                    id="mvp-code"
                    name="dialCode"
                    aria-label="Country dialing code"
                    value={values.dialCode}
                    onChange={handleFieldChange('dialCode')}
                    className="sh-adm-code-select"
                  >
                    {ADMISSION_COUNTRIES.map((country) => (
                      <option key={country.code} value={country.dialCode}>
                        {country.dialCode}
                      </option>
                    ))}
                  </select>
                  <input
                    id="mvp-mobile"
                    name="mobile"
                    type="tel"
                    required
                    placeholder="98765 43210"
                    value={values.mobile}
                    onChange={handleFieldChange('mobile')}
                    aria-invalid={Boolean(errors.mobile)}
                    aria-describedby={errors.mobile ? 'err-mobile' : undefined}
                    className={`sh-adm-input${errors.mobile ? ' is-invalid' : ''}`}
                  />
                </div>
                {errors.mobile && (
                  <p id="err-mobile" className="sh-adm-field-err" role="alert">
                    {errors.mobile}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="mvp-programme" className="sh-adm-label">
                  Programme Selection <span className="sh-adm-req">*</span>
                </label>
                <select
                  id="mvp-programme"
                  name="programme"
                  required
                  value={values.programme}
                  onChange={handleFieldChange('programme')}
                  aria-invalid={Boolean(errors.programme)}
                  className={`sh-adm-select${errors.programme ? ' is-invalid' : ''}`}
                >
                  <option value="">-- Select a Programme --</option>
                  {publishedCourses.map((course) => (
                    <option key={course.slug} value={course.title}>
                      {course.title} ({course.degree || course.level} · {course.field})
                    </option>
                  ))}
                </select>
                {errors.programme && (
                  <p className="sh-adm-field-err" role="alert">
                    {errors.programme}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="mvp-qual" className="sh-adm-label">
                  Highest Educational Qualification <span className="sh-adm-req">*</span>
                </label>
                <input
                  id="mvp-qual"
                  name="qualification"
                  type="text"
                  required
                  placeholder="e.g. Bachelor's Degree, Diploma"
                  value={values.qualification}
                  onChange={handleFieldChange('qualification')}
                  aria-invalid={Boolean(errors.qualification)}
                  aria-describedby={errors.qualification ? 'err-qual' : undefined}
                  className={`sh-adm-input${errors.qualification ? ' is-invalid' : ''}`}
                />
                {errors.qualification && (
                  <p id="err-qual" className="sh-adm-field-err" role="alert">
                    {errors.qualification}
                  </p>
                )}
              </div>

              <div className="sh-adm-form-col-2">
                <label htmlFor="mvp-msg" className="sh-adm-label">
                  Additional Message (Optional)
                </label>
                <textarea
                  id="mvp-msg"
                  name="message"
                  rows={3}
                  placeholder="Share any questions for the admissions team..."
                  value={values.message}
                  onChange={handleFieldChange('message')}
                  className="sh-adm-textarea"
                />
              </div>

              <div className="sh-adm-form-col-2">
                <label className="sh-adm-consent-label">
                  <input
                    id="mvp-consent"
                    name="consent"
                    type="checkbox"
                    checked={values.consent}
                    onChange={handleFieldChange('consent')}
                    aria-invalid={Boolean(errors.consent)}
                    aria-describedby={errors.consent ? 'err-consent' : undefined}
                    className="sh-adm-consent-checkbox"
                  />
                  <span className="sh-adm-consent-text">
                    I give permission to be contacted by the SkillsPath admissions team regarding
                    my admission enquiry. <span className="sh-adm-req">*</span>
                  </span>
                </label>
                {errors.consent && (
                  <p id="err-consent" className="sh-adm-field-err" role="alert">
                    {errors.consent}
                  </p>
                )}
              </div>

              <div className="sh-adm-form-col-2 sh-adm-enq-actions">
                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="sh-adm-enq-submit-btn"
                >
                  <span className="sh-adm-enq-submit-btn__shine" aria-hidden="true" />
                  <span className="sh-adm-enq-submit-btn__label">
                    {status === 'submitting' ? 'Submitting...' : 'Submit Enquiry'}
                  </span>
                  <span className="sh-adm-enq-submit-btn__arrow" aria-hidden="true">
                    <AdmissionIcon name="send" />
                  </span>
                </button>
                <span className="sh-adm-form-required-note">
                  Submitting an enquiry does not create or submit a formal admission application.
                </span>
              </div>
            </form>
          )}

          {status === 'error' && (
            <div className="sh-adm-failure-box" role="alert">
              <span style={{ fontSize: 13, lineHeight: '20px' }}>
                {submitError || 'We could not submit your enquiry right now. Please try again.'}
              </span>
              <button type="button" className="sh-adm-retry-btn" onClick={performSubmit}>
                Retry
              </button>
            </div>
          )}
          </div>
        </div>
      </div>
    </section>
  );
}
