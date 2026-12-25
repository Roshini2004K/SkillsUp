import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { submitLead } from '../api/leads';
import { usePlatform } from '../context/PlatformContext';
import { ADVISOR_SECTION } from '../data/degree';
import { PROGRAMS } from '../data/programs';
import { getFeeListNotice } from '../data/fees.config';
import { formatCurrencyAmount } from '../services/countryCurrencyService';
import { coursesService, usePublishedCourses } from '../services/domainServices';
import Stepper from './Stepper';

const STORAGE_KEY = 'learnsphere_lead_form_v1';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_DIGITS_MIN = 7;
const PHONE_DIGITS_MAX = 15;
const PHONE_ALLOWED_RE = /^[+\d\s().-]+$/;

const FORM_STEPS = [
  { id: 'contact', label: 'Contact details', shortLabel: 'Details' },
  { id: 'program', label: 'Program & schedule', shortLabel: 'Program' },
  { id: 'review', label: 'Review & submit', shortLabel: 'Review' },
];

function validateField(field, value) {
  const trimmed = String(value ?? '').trim();
  switch (field) {
    case 'fullName':
      if (!trimmed) return 'Full name is required.';
      if (trimmed.length < 2) return 'Enter at least 2 characters for your full name.';
      return '';
    case 'email':
      if (!trimmed) return 'Email address is required.';
      if (!EMAIL_RE.test(trimmed)) return 'Enter a valid email address (e.g. name@example.com).';
      return '';
    case 'phone': {
      if (!trimmed) return 'Phone number is required.';
      if (!PHONE_ALLOWED_RE.test(trimmed)) return 'Use digits, spaces, +, -, or parentheses only.';
      const digits = trimmed.replace(/\D/g, '');
      if (digits.length < PHONE_DIGITS_MIN || digits.length > PHONE_DIGITS_MAX) {
        return 'Enter a valid phone number (7 to 15 digits).';
      }
      return '';
    }
    case 'country':
      return trimmed ? '' : 'Please select your country.';
    case 'program':
      return trimmed ? '' : 'Please select a program of interest.';
    case 'bestTime':
      return trimmed ? '' : 'Please choose the best time to call.';
    default:
      return '';
  }
}

function getStepFields(stepIndex) {
  if (stepIndex === 0) return ['fullName', 'email', 'phone'];
  if (stepIndex === 1) return ['country', 'program', 'bestTime'];
  return ['fullName', 'email', 'phone', 'country', 'program', 'bestTime'];
}

function readPersistedState(fallbackValues) {
  if (typeof window === 'undefined') return { values: fallbackValues, step: 0 };
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { values: fallbackValues, step: 0 };
    const parsed = JSON.parse(raw);
    const merged = { ...fallbackValues, ...(parsed.values || {}) };
    const safeStep = Number.isInteger(parsed.step)
      ? Math.max(0, Math.min(FORM_STEPS.length - 1, parsed.step))
      : 0;
    return { values: merged, step: safeStep };
  } catch {
    return { values: fallbackValues, step: 0 };
  }
}

export default function LeadForm({
  content = ADVISOR_SECTION,
  defaultProgram = '',
  storageKey = STORAGE_KEY,
}) {
  const { countryCode } = usePlatform();
  const baseId = useId();
  const inFlightRef = useRef(false);

  const fallbackValues = useMemo(
    () => ({
      fullName: '',
      email: '',
      phone: '',
      country: content.countries[0] || 'India',
      program:
        defaultProgram && content.programOptions.includes(defaultProgram)
          ? defaultProgram
          : content.programOptions[0] || PROGRAMS[0].title,
      bestTime: content.callTimes[0] || '',
    }),
    [content.countries, content.programOptions, content.callTimes, defaultProgram]
  );

  const initialPersisted = useMemo(() => readPersistedState(fallbackValues), [fallbackValues]);

  const [values, setValues] = useState(initialPersisted.values);
  const [step, setStep] = useState(initialPersisted.step);
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState('idle'); // 'idle' | 'submitting' | 'success' | 'error'
  const [submitError, setSubmitError] = useState('');
  const [receipt, setReceipt] = useState(null);

  const { courses } = usePublishedCourses();
  const availablePrograms = courses.length > 0 ? courses : PROGRAMS;
  const programOptions = useMemo(() => {
    const titles = availablePrograms.map((p) => p.title).filter(Boolean);
    if (titles.length > 0) return titles;
    return content.programOptions || [];
  }, [availablePrograms, content.programOptions]);

  // Sync external program selection (e.g. clicking "Apply now" on a program card)
  useEffect(() => {
    if (defaultProgram && programOptions.includes(defaultProgram)) {
      setValues((prev) => ({ ...prev, program: defaultProgram }));
    }
  }, [defaultProgram, programOptions]);

  // Persist state in sessionStorage so refreshes never lose entered data
  useEffect(() => {
    if (status === 'success' || typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify({ values, step }));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, [values, step, status, storageKey]);

  const allErrors = useMemo(() => {
    const out = {};
    for (const field of ['fullName', 'email', 'phone', 'country', 'program', 'bestTime']) {
      const msg = validateField(field, values[field]);
      if (msg) out[field] = msg;
    }
    return out;
  }, [values]);

  const currentFields = getStepFields(step);
  const canProceed = currentFields.every((field) => !allErrors[field]);

  const selectedProgramRecord = useMemo(
    () => availablePrograms.find((p) => p.title === values.program) || availablePrograms[0],
    [availablePrograms, values.program]
  );
  const selectedPricing = useMemo(
    () => coursesService.getCoursePriceForCountry(selectedProgramRecord, countryCode),
    [selectedProgramRecord, countryCode]
  );

  const handleChange = (field) => (event) => {
    const nextVal = event.target.value;
    setValues((prev) => ({ ...prev, [field]: nextVal }));
    setTouched((prev) => ({ ...prev, [field]: true }));
    if (status === 'error') {
      setStatus('idle');
      setSubmitError('');
    }
  };

  const handleBlur = (field) => () => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleNext = () => {
    const nextTouched = { ...touched };
    currentFields.forEach((f) => {
      nextTouched[f] = true;
    });
    setTouched(nextTouched);
    if (!canProceed) return;
    setStep((prev) => Math.min(FORM_STEPS.length - 1, prev + 1));
  };

  const handleBack = () => {
    setStatus('idle');
    setSubmitError('');
    setStep((prev) => Math.max(0, prev - 1));
  };

  const performSubmit = async () => {
    if (inFlightRef.current || status === 'submitting') return;

    const allTouched = {
      fullName: true,
      email: true,
      phone: true,
      country: true,
      program: true,
      bestTime: true,
    };
    setTouched(allTouched);

    if (Object.keys(allErrors).length > 0) {
      const firstInvalidStep = ['fullName', 'email', 'phone'].some((f) => allErrors[f]) ? 0 : 1;
      setStep(firstInvalidStep);
      return;
    }

    inFlightRef.current = true;
    setStatus('submitting');
    setSubmitError('');

    try {
      const response = await submitLead({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        country: values.country,
        countryCode,
        program: values.program,
        bestTime: values.bestTime,
        source: 'advisor_wizard',
      });
      setReceipt(response);
      setStatus('success');
      try {
        window.sessionStorage.removeItem(storageKey);
      } catch {
        // Ignore storage errors
      }
    } catch (err) {
      setStatus('error');
      setSubmitError(err?.message || 'Unable to submit your request. Please try again.');
    } finally {
      inFlightRef.current = false;
    }
  };

  const handleFormSubmit = (event) => {
    event.preventDefault();
    if (step < FORM_STEPS.length - 1) {
      handleNext();
      return;
    }
    performSubmit();
  };

  const handleReset = () => {
    setReceipt(null);
    setStatus('idle');
    setSubmitError('');
    setTouched({});
    setStep(0);
    setValues({
      ...fallbackValues,
      fullName: '',
      email: '',
      phone: '',
    });
    try {
      window.sessionStorage.removeItem(storageKey);
    } catch {
      // Ignore storage errors
    }
  };

  const fieldError = (field) => (touched[field] ? allErrors[field] : '');

  return (
    <div className="ls-conic-frame ls-conic-frame--form">
      <div className="ls-form-card">
        {status === 'success' && receipt ? (
          <div className="ls-form-success" role="status" aria-live="polite">
            <span className="ls-success-badge" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
            <h3 className="ls-form-title">{content.successTitle}</h3>
            <p className="ls-form-sub">{content.successMessage}</p>
            <dl className="ls-success-meta">
              <div>
                <dt>Reference ID</dt>
                <dd>{receipt.referenceId || receipt.localReferenceId}</dd>
              </div>
              <div>
                <dt>Applicant</dt>
                <dd>{receipt.data?.fullName || values.fullName}</dd>
              </div>
              <div>
                <dt>Program</dt>
                <dd>{receipt.data?.programme || receipt.data?.program || values.program}</dd>
              </div>
              <div>
                <dt>Preferred window</dt>
                <dd>{receipt.data?.bestTime || values.bestTime}</dd>
              </div>
            </dl>
            <button type="button" className="ls-btn ls-btn--ghost" onClick={handleReset}>
              {content.resetLabel}
            </button>
          </div>
        ) : (
          <form className="ls-lead-form" onSubmit={handleFormSubmit} noValidate>
            <div className="ls-form-head">
              <h3 className="ls-form-title">{content.formTitle}</h3>
              <p className="ls-form-sub">{content.formSubtitle}</p>
            </div>

            <Stepper
              steps={FORM_STEPS}
              currentStep={step}
              canProceed={canProceed}
              isSubmitting={status === 'submitting'}
              onBack={handleBack}
              onNext={handleNext}
              submitLabel={content.submitLabel}
              submittingLabel={content.submittingLabel}
            >
              {step === 0 && (
                <div className="ls-form-grid">
                  <div className="ls-field ls-field--full">
                    <label htmlFor={`${baseId}-name`} className="ls-label">
                      Full name <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id={`${baseId}-name`}
                      name="fullName"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="Priya Sharma"
                      value={values.fullName}
                      onChange={handleChange('fullName')}
                      onBlur={handleBlur('fullName')}
                      aria-invalid={Boolean(fieldError('fullName'))}
                      aria-describedby={fieldError('fullName') ? `${baseId}-name-err` : undefined}
                      className={`ls-input${fieldError('fullName') ? ' is-invalid' : ''}`}
                    />
                    {fieldError('fullName') && (
                      <p id={`${baseId}-name-err`} className="ls-field-err" role="alert">
                        {fieldError('fullName')}
                      </p>
                    )}
                  </div>

                  <div className="ls-field ls-field--full">
                    <label htmlFor={`${baseId}-email`} className="ls-label">
                      Email address <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id={`${baseId}-email`}
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={values.email}
                      onChange={handleChange('email')}
                      onBlur={handleBlur('email')}
                      aria-invalid={Boolean(fieldError('email'))}
                      aria-describedby={fieldError('email') ? `${baseId}-email-err` : undefined}
                      className={`ls-input${fieldError('email') ? ' is-invalid' : ''}`}
                    />
                    {fieldError('email') && (
                      <p id={`${baseId}-email-err`} className="ls-field-err" role="alert">
                        {fieldError('email')}
                      </p>
                    )}
                  </div>

                  <div className="ls-field ls-field--full">
                    <label htmlFor={`${baseId}-phone`} className="ls-label">
                      Phone number <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id={`${baseId}-phone`}
                      name="phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      placeholder="+91 98765 43210"
                      value={values.phone}
                      onChange={handleChange('phone')}
                      onBlur={handleBlur('phone')}
                      aria-invalid={Boolean(fieldError('phone'))}
                      aria-describedby={fieldError('phone') ? `${baseId}-phone-err` : undefined}
                      className={`ls-input${fieldError('phone') ? ' is-invalid' : ''}`}
                    />
                    {fieldError('phone') && (
                      <p id={`${baseId}-phone-err`} className="ls-field-err" role="alert">
                        {fieldError('phone')}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="ls-form-grid">
                  <div className="ls-field ls-field--full">
                    <label htmlFor={`${baseId}-program`} className="ls-label">
                      Program of interest <span aria-hidden="true">*</span>
                    </label>
                    <select
                      id={`${baseId}-program`}
                      name="program"
                      required
                      value={values.program}
                      onChange={handleChange('program')}
                      onBlur={handleBlur('program')}
                      aria-invalid={Boolean(fieldError('program'))}
                      aria-describedby={fieldError('program') ? `${baseId}-program-err` : undefined}
                      className={`ls-select${fieldError('program') ? ' is-invalid' : ''}`}
                    >
                      {programOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    {fieldError('program') && (
                      <p id={`${baseId}-program-err`} className="ls-field-err" role="alert">
                        {fieldError('program')}
                      </p>
                    )}
                  </div>

                  {selectedProgramRecord && (
                    <div className="ls-field ls-field--full">
                      <div className="ls-program-summary-chip">
                        <span>{selectedProgramRecord.months} months</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Total {formatCurrencyAmount(selectedPricing.totalFee, countryCode)} (
                          {selectedPricing.currency})
                        </span>
                        <span aria-hidden="true">·</span>
                        <strong>
                          {formatCurrencyAmount(selectedPricing.monthlyEmi, countryCode)}/mo (0%
                          EMI)
                        </strong>
                      </div>
                      <p style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--ls-muted, #5A546E)' }}>
                        {getFeeListNotice(selectedPricing.currency)}
                      </p>
                    </div>
                  )}

                  <div className="ls-field">
                    <label htmlFor={`${baseId}-country`} className="ls-label">
                      Country <span aria-hidden="true">*</span>
                    </label>
                    <select
                      id={`${baseId}-country`}
                      name="country"
                      required
                      value={values.country}
                      onChange={handleChange('country')}
                      onBlur={handleBlur('country')}
                      aria-invalid={Boolean(fieldError('country'))}
                      aria-describedby={fieldError('country') ? `${baseId}-country-err` : undefined}
                      className={`ls-select${fieldError('country') ? ' is-invalid' : ''}`}
                    >
                      {content.countries.map((country) => (
                        <option key={country} value={country}>
                          {country}
                        </option>
                      ))}
                    </select>
                    {fieldError('country') && (
                      <p id={`${baseId}-country-err`} className="ls-field-err" role="alert">
                        {fieldError('country')}
                      </p>
                    )}
                  </div>

                  <div className="ls-field">
                    <label htmlFor={`${baseId}-time`} className="ls-label">
                      Best time to call <span aria-hidden="true">*</span>
                    </label>
                    <select
                      id={`${baseId}-time`}
                      name="bestTime"
                      required
                      value={values.bestTime}
                      onChange={handleChange('bestTime')}
                      onBlur={handleBlur('bestTime')}
                      aria-invalid={Boolean(fieldError('bestTime'))}
                      aria-describedby={fieldError('bestTime') ? `${baseId}-time-err` : undefined}
                      className={`ls-select${fieldError('bestTime') ? ' is-invalid' : ''}`}
                    >
                      {content.callTimes.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                    {fieldError('bestTime') && (
                      <p id={`${baseId}-time-err`} className="ls-field-err" role="alert">
                        {fieldError('bestTime')}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="ls-review-box" aria-label="Review your details">
                  <p className="ls-review-intro">
                    Please check your information before sending your request.
                  </p>
                  <dl className="ls-success-meta ls-review-list">
                    <div>
                      <dt>Full name</dt>
                      <dd>{values.fullName.trim()}</dd>
                    </div>
                    <div>
                      <dt>Email</dt>
                      <dd>{values.email.trim()}</dd>
                    </div>
                    <div>
                      <dt>Phone</dt>
                      <dd>{values.phone.trim()}</dd>
                    </div>
                    <div>
                      <dt>Country</dt>
                      <dd>{values.country}</dd>
                    </div>
                    <div>
                      <dt>Program</dt>
                      <dd>{values.program}</dd>
                    </div>
                    {selectedProgramRecord && (
                      <div>
                        <dt>Tuition &amp; 0% EMI ({selectedPricing.currency})</dt>
                        <dd>
                          {formatCurrencyAmount(selectedPricing.totalFee, countryCode)} (
                          {formatCurrencyAmount(selectedPricing.monthlyEmi, countryCode)}
                          /mo × {selectedProgramRecord.months} mo)
                        </dd>
                      </div>
                    )}
                    <div>
                      <dt>Best time to call</dt>
                      <dd>{values.bestTime}</dd>
                    </div>
                  </dl>

                  {status === 'error' && (
                    <div className="ls-submit-error-box" role="alert">
                      <p className="ls-field-err">{submitError}</p>
                      <button
                        type="button"
                        className="ls-btn ls-btn--ghost ls-btn--sm"
                        onClick={performSubmit}
                      >
                        {content.retryLabel || 'Try again'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </Stepper>
          </form>
        )}
      </div>
    </div>
  );
}
