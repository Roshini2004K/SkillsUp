import { useEffect, useRef, useState } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { fetchSupportEnquiriesApi } from '../api/backendApi';
import { submitContact } from '../api/leads';
import { usePlatform } from '../context/PlatformContext';
import { getCountryConfig } from '../services/countryCurrencyService';
import contactBannerImg from '../assets/hero/slide-3.png';
import '../styles/aboutContactPages.css';

const COUNTRY_CODES = ['+91', '+44', '+1', '+971', '+65', '+61'];

const COUNTRIES = [
  'India',
  'United Kingdom',
  'United States',
  'United Arab Emirates',
  'Singapore',
  'Australia',
  'Other',
];

const ENQUIRY_CATEGORIES = [
  'MBA Programme',
  'Diploma Programme',
  'Admission Assistance',
  'Fees and Payment',
  'Smart Campus / Learning Support',
  'General Enquiry',
];

const SUPPORT_ROUTING_CARDS = [
  {
    category: 'MBA Programme',
    title: 'Programme Information',
    description: 'Explore MBA and Diploma options.',
    icon: 'menu_book',
  },
  {
    category: 'Admission Assistance',
    title: 'Admission Support',
    description: 'Understand application and document requirements.',
    icon: 'fact_check',
  },
  {
    category: 'Fees and Payment',
    title: 'Fee Assistance',
    description: 'Ask about programme fees and available payment options.',
    icon: 'payments',
  },
  {
    category: 'Smart Campus / Learning Support',
    title: 'Learning Support',
    description: 'Get guidance about Smart Campus access after enrolment.',
    icon: 'laptop_mac',
  },
];

const CONTACT_FAQS = [
  {
    q: 'How can I enquire about an MBA programme?',
    a: 'You can browse available MBA programmes in the Course Catalog or submit an enquiry through the form above by selecting MBA Programme as your enquiry category.',
  },
  {
    q: 'How can I get information about Diploma programmes?',
    a: 'Diploma programme options are listed in the Course Catalog. For specific questions, select Diploma Programme in the enquiry form and share your details.',
  },
  {
    q: 'Where can I find admission requirements?',
    a: 'General eligibility and document guidance are outlined on the Admissions page, and programme-specific criteria appear on individual programme detail pages.',
  },
  {
    q: 'How can I get information about fees and EMI?',
    a: 'Select Fees and Payment in the enquiry form to request details on programme fees and available payment options for your chosen programme.',
  },
  {
    q: 'How do I get help with my application?',
    a: 'Choose Admission Assistance in the enquiry form above and describe where you need support with your application or documents.',
  },
  {
    q: 'When can I access Smart Campus?',
    a: 'Access to Smart Campus is provided after your admission is approved and your enrolment is confirmed.',
  },
];

function IconArrow({ direction = 'right', className = 'sp-ac-btn-ic' }) {
  if (direction === 'up') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 19V5" />
        <path d="M6 11l6-6 6 6" />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </svg>
  );
}

function SupportIcon({ name }) {
  switch (name) {
    case 'menu_book':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </svg>
      );
    case 'fact_check':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M7 9h4M7 13h3M14 11l2 2 3-3" />
        </svg>
      );
    case 'payments':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <line x1="2" y1="10" x2="22" y2="10" />
        </svg>
      );
    default:
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="12" rx="2" />
          <line x1="2" y1="20" x2="22" y2="20" />
        </svg>
      );
  }
}

const INITIAL_FORM = {
  fullName: '',
  email: '',
  countryCode: '+91',
  mobile: '',
  country: '',
  enquiryCategory: '',
  subject: '',
  message: '',
  consent: false,
};

function validateContactForm(values) {
  const errors = {};
  const fullName = values.fullName.trim();
  const email = values.email.trim();
  const mobileDigits = values.mobile.replace(/[\s\-()]/g, '');
  const message = values.message.trim();

  if (!fullName || fullName.length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!mobileDigits || !/^\d{7,15}$/.test(mobileDigits)) {
    errors.mobile = 'Please enter a valid mobile number (7 to 15 digits).';
  }
  if (!values.country) {
    errors.country = 'Please select your country.';
  }
  if (!values.enquiryCategory) {
    errors.enquiryCategory = 'Please select an enquiry category.';
  }
  if (!message) {
    errors.message = 'Please enter your message.';
  }
  if (!values.consent) {
    errors.consent = 'Please confirm permission to be contacted.';
  }

  return errors;
}

export default function ContactPage() {
  const { user, isApiSession } = usePlatform();
  const [values, setValues] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // 'idle' | 'submitting' | 'success' | 'error'
  const [submitError, setSubmitError] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [myEnquiries, setMyEnquiries] = useState([]);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const formSectionRef = useRef(null);
  const fullNameRef = useRef(null);

  useEffect(() => {
    if (!user) return;
    const countryName = getCountryConfig(user.countryCode || 'IN').name;
    const matchedCountry = COUNTRIES.includes(countryName) ? countryName : 'Other';
    setValues((prev) => ({
      ...prev,
      fullName: prev.fullName || user.fullName || '',
      email: prev.email || user.email || '',
      country: prev.country || matchedCountry,
      mobile: prev.mobile || user.phone || '',
    }));
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    if (!isApiSession) {
      setMyEnquiries([]);
      return undefined;
    }
    fetchSupportEnquiriesApi()
      .then((list) => {
        if (!cancelled) setMyEnquiries(list);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isApiSession, receipt]);

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleFieldChange = (field) => (event) => {
    const nextValue = field === 'consent' ? event.target.checked : event.target.value;
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (status === 'error') {
      setStatus('idle');
      setSubmitError('');
    }
  };

  const handleSupportCardSelect = (category) => {
    setValues((prev) => ({ ...prev, enquiryCategory: category }));
    setErrors((prev) => {
      if (!prev.enquiryCategory) return prev;
      const next = { ...prev };
      delete next.enquiryCategory;
      return next;
    });
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => fullNameRef.current?.focus(), 350);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (status === 'submitting') return;

    setReceipt(null);
    setSubmitError('');

    const validationErrors = validateContactForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setStatus('submitting');

    const optionalSubject = values.subject.trim();
    const mappedSubject =
      optionalSubject.length >= 3
        ? `[${values.enquiryCategory}] ${optionalSubject}`
        : optionalSubject
          ? `${values.enquiryCategory} — ${optionalSubject}`
          : values.enquiryCategory;

    const mappedMessage = [
      `Category: ${values.enquiryCategory}`,
      `Country: ${values.country}`,
      `Mobile: ${values.countryCode} ${values.mobile.trim()}`,
      `Consent: Confirmed`,
      '',
      values.message.trim(),
    ].join('\n');

    try {
      const response = await submitContact({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        subject: mappedSubject,
        message: mappedMessage,
      });

      if (!response?.ok) {
        throw new Error('The server could not process your enquiry right now. Please try again.');
      }

      setReceipt(response);
      setStatus('success');
      setValues(INITIAL_FORM);
      setErrors({});
    } catch (err) {
      setStatus('error');
      setSubmitError(
        err?.message || 'Submission failed. Please check your connection or try again later.'
      );
    }
  };

  return (
    <div className="sp-shell sp-ac-root">
      <Header alwaysSolid />

      <main id="main-content" className="sp-ac-main">
        {/* BAND 1 – FULL-BLEED PANORAMIC EDITORIAL BANNER */}
        <section className="sp-ac-contact-banner" aria-labelledby="contact-banner-heading">
          <img
            src={contactBannerImg}
            alt="Admissions advisor speaking with a prospective learner in a contemporary university advising lounge"
            className="sp-ac-banner-bg"
          />
          <div className="sp-ac-banner-overlay-1" aria-hidden="true" />
          <div className="sp-ac-banner-overlay-2" aria-hidden="true" />

          <div className="sp-ac-container">
            <div className="sp-ac-banner-inner">
              <div className="sp-ac-pill sp-ac-pill--navy">
                <span className="sp-ac-pill-dot" aria-hidden="true" />
                <span>Contact SkillsPath</span>
              </div>

              <h1 id="contact-banner-heading" className="sp-ac-h1">
                We&apos;re Here to Help You Move Forward
              </h1>

              <p className="sp-ac-body-lg sp-ac-body-lg--light" style={{ maxWidth: '576px' }}>
                Have questions about our MBA or Diploma programmes, admission process or learning
                experience? Get in touch with the SkillsPath team.
              </p>

              <div className="sp-ac-btn-row" style={{ paddingTop: '4px' }}>
                <a
                  href="#enquiry-form"
                  className="sp-ac-btn sp-ac-btn--primary"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('enquiry-form');
                  }}
                >
                  <span>Send an Enquiry</span>
                  <IconArrow className="sp-ac-btn-ic sp-ac-btn-ic--shift" />
                </a>
                <a
                  href="#contact-faq"
                  className="sp-ac-btn sp-ac-btn--ghost-dark"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('contact-faq');
                  }}
                >
                  <span>Browse FAQs</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* BAND 2 – SPLIT CONTACT WORKSPACE (LEFT: CONTACT INFO RAIL | RIGHT: ENQUIRY FORM) */}
        <section className="sp-ac-sec sp-ac-sec--low" aria-labelledby="contact-info-heading">
          <div className="sp-ac-container">
            <div className="sp-ac-split-grid">
              {/* LEFT RAIL (4 COLS) – CONTACT INFORMATION */}
              <aside id="contact-info" className="sp-ac-col-4 sp-ac-info-rail">
                <div style={{ marginBottom: '4px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <span className="sp-ac-pill">Contact Information</span>
                  <h2 id="contact-info-heading" className="sp-ac-h2 sp-ac-h2--split">
                    Get in Touch with SkillsPath
                  </h2>
                </div>

                <article className="sp-ac-info-card sp-ac-card-anim">
                  <span className="sp-ac-icon-badge sp-ac-icon-badge--sm">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <path d="M22 6l-10 7L2 6" />
                    </svg>
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
                    <h3 className="sp-ac-title-md">Email Support</h3>
                    <p id="configured-email-display" className="sp-ac-body-md" style={{ color: '#0f172a' }}>
                      Use the Admissions &amp; General Enquiry Form on this page to reach our team.
                    </p>
                    <p className="sp-ac-body-sm">
                      Direct official email details will be published here once approved.
                    </p>
                  </div>
                </article>

                <article className="sp-ac-info-card sp-ac-card-anim">
                  <span className="sp-ac-icon-badge sp-ac-icon-badge--sm">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
                    <h3 className="sp-ac-title-md">Phone Support</h3>
                    <p id="configured-phone-display" className="sp-ac-body-md" style={{ color: '#0f172a' }}>
                      Contact details will be updated soon.
                    </p>
                    <p className="sp-ac-body-sm">
                      Official phone number with country code will appear here once configured.
                    </p>
                  </div>
                </article>

                <article className="sp-ac-info-card sp-ac-card-anim">
                  <span className="sp-ac-icon-badge sp-ac-icon-badge--sm">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                      <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                    </svg>
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
                    <h3 className="sp-ac-title-md">Admissions Assistance</h3>
                    <p className="sp-ac-body-sm">
                      Need guidance with programme selection or admission requirements? Send us your
                      enquiry.
                    </p>
                  </div>
                </article>
              </aside>

              {/* RIGHT WORKSPACE (8 COLS) – CONTACT FORM */}
              <div id="enquiry-form" ref={formSectionRef} className="sp-ac-col-8 sp-ac-form-panel">
                <div className="sp-ac-form-head">
                  <span className="sp-ac-pill">Enquiry Form</span>
                  <h2 className="sp-ac-h2 sp-ac-h2--split">Send Us Your Enquiry</h2>
                  <p className="sp-ac-body-md">
                    Complete the form below and share how we can assist you.
                  </p>
                </div>

                {status === 'success' && receipt && (
                  <div
                    id="form-success-banner"
                    role="status"
                    aria-live="polite"
                    className="sp-ac-banner-alert sp-ac-banner-alert--success"
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }} aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M9 12l2 2 4-4" />
                    </svg>
                    <div>
                      <h3 className="sp-ac-title-md">Enquiry Submitted</h3>
                      <p className="sp-ac-body-md" style={{ marginTop: '4px' }}>
                        Your enquiry has been received by the SkillsPath support queue.
                        {receipt.referenceId ? (
                          <>
                            {' '}
                            Reference ID: <strong>{receipt.referenceId}</strong>.
                          </>
                        ) : null}
                      </p>
                    </div>
                  </div>
                )}

                {status === 'error' && submitError && (
                  <div
                    id="form-error-banner"
                    role="alert"
                    className="sp-ac-banner-alert sp-ac-banner-alert--error"
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }} aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <div>
                      <h3 className="sp-ac-title-md" style={{ color: 'var(--ac-error-ink)' }}>
                        Unable to Submit Enquiry
                      </h3>
                      <p className="sp-ac-body-md" style={{ color: 'var(--ac-error-ink)', marginTop: '4px' }}>
                        {submitError}
                      </p>
                    </div>
                  </div>
                )}

                <form id="contact-enquiry-form" noValidate className="sp-ac-form" onSubmit={handleSubmit}>
                  <div className="sp-ac-form-grid-2">
                    {/* Full Name */}
                    <div className="sp-ac-field">
                      <label htmlFor="full-name" className="sp-ac-label">
                        Full Name <span className="sp-ac-req" aria-hidden="true">*</span>
                      </label>
                      <input
                        id="full-name"
                        ref={fullNameRef}
                        name="fullName"
                        type="text"
                        required
                        autoComplete="name"
                        placeholder="Enter your full name"
                        value={values.fullName}
                        onChange={handleFieldChange('fullName')}
                        aria-invalid={Boolean(errors.fullName)}
                        className={`sp-ac-input${errors.fullName ? ' is-invalid' : ''}`}
                      />
                      {errors.fullName && (
                        <p id="full-name-error" className="sp-ac-err-msg" role="alert">
                          {errors.fullName}
                        </p>
                      )}
                    </div>

                    {/* Email Address */}
                    <div className="sp-ac-field">
                      <label htmlFor="email-address" className="sp-ac-label">
                        Email Address <span className="sp-ac-req" aria-hidden="true">*</span>
                      </label>
                      <input
                        id="email-address"
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="name@domain.com"
                        value={values.email}
                        onChange={handleFieldChange('email')}
                        aria-invalid={Boolean(errors.email)}
                        className={`sp-ac-input${errors.email ? ' is-invalid' : ''}`}
                      />
                      {errors.email && (
                        <p id="email-address-error" className="sp-ac-err-msg" role="alert">
                          {errors.email}
                        </p>
                      )}
                    </div>

                    {/* Mobile Number with Country Code */}
                    <div className="sp-ac-field">
                      <label htmlFor="mobile-number" className="sp-ac-label">
                        Mobile Number <span className="sp-ac-req" aria-hidden="true">*</span>
                      </label>
                      <div className="sp-ac-phone-row">
                        <select
                          id="country-code"
                          name="countryCode"
                          aria-label="Country calling code"
                          value={values.countryCode}
                          onChange={handleFieldChange('countryCode')}
                          className="sp-ac-select sp-ac-code-select"
                        >
                          {COUNTRY_CODES.map((code) => (
                            <option key={code} value={code}>
                              {code}
                            </option>
                          ))}
                        </select>
                        <input
                          id="mobile-number"
                          name="mobile"
                          type="tel"
                          required
                          autoComplete="tel-national"
                          placeholder="Enter mobile number"
                          value={values.mobile}
                          onChange={handleFieldChange('mobile')}
                          aria-invalid={Boolean(errors.mobile)}
                          className={`sp-ac-input sp-ac-phone-input${errors.mobile ? ' is-invalid' : ''}`}
                        />
                      </div>
                      {errors.mobile && (
                        <p id="mobile-number-error" className="sp-ac-err-msg" role="alert">
                          {errors.mobile}
                        </p>
                      )}
                    </div>

                    {/* Country */}
                    <div className="sp-ac-field">
                      <label htmlFor="country" className="sp-ac-label">
                        Country <span className="sp-ac-req" aria-hidden="true">*</span>
                      </label>
                      <select
                        id="country"
                        name="country"
                        required
                        value={values.country}
                        onChange={handleFieldChange('country')}
                        aria-invalid={Boolean(errors.country)}
                        className={`sp-ac-select${errors.country ? ' is-invalid' : ''}`}
                      >
                        <option value="">Select your country</option>
                        {COUNTRIES.map((countryName) => (
                          <option key={countryName} value={countryName}>
                            {countryName}
                          </option>
                        ))}
                      </select>
                      {errors.country && (
                        <p id="country-error" className="sp-ac-err-msg" role="alert">
                          {errors.country}
                        </p>
                      )}
                    </div>

                    {/* Enquiry Category */}
                    <div className="sp-ac-field">
                      <label htmlFor="enquiry-category" className="sp-ac-label">
                        Enquiry Category <span className="sp-ac-req" aria-hidden="true">*</span>
                      </label>
                      <select
                        id="enquiry-category"
                        name="enquiryCategory"
                        required
                        value={values.enquiryCategory}
                        onChange={handleFieldChange('enquiryCategory')}
                        aria-invalid={Boolean(errors.enquiryCategory)}
                        className={`sp-ac-select${errors.enquiryCategory ? ' is-invalid' : ''}`}
                      >
                        <option value="">Select a category</option>
                        {ENQUIRY_CATEGORIES.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                      {errors.enquiryCategory && (
                        <p id="enquiry-category-error" className="sp-ac-err-msg" role="alert">
                          {errors.enquiryCategory}
                        </p>
                      )}
                    </div>

                    {/* Subject (Optional) */}
                    <div className="sp-ac-field">
                      <label htmlFor="subject" className="sp-ac-label">
                        Subject <span className="sp-ac-opt">(Optional)</span>
                      </label>
                      <input
                        id="subject"
                        name="subject"
                        type="text"
                        placeholder="Brief summary of your question"
                        value={values.subject}
                        onChange={handleFieldChange('subject')}
                        className="sp-ac-input"
                      />
                    </div>
                  </div>

                  {/* Your Message */}
                  <div className="sp-ac-field">
                    <label htmlFor="message" className="sp-ac-label">
                      Your Message <span className="sp-ac-req" aria-hidden="true">*</span>
                    </label>
                    <textarea
                      id="message"
                      name="message"
                      rows={4}
                      required
                      placeholder="Share your questions about programmes, admissions, fees, or learning access"
                      value={values.message}
                      onChange={handleFieldChange('message')}
                      aria-invalid={Boolean(errors.message)}
                      className={`sp-ac-textarea${errors.message ? ' is-invalid' : ''}`}
                    />
                    {errors.message && (
                      <p id="message-error" className="sp-ac-err-msg" role="alert">
                        {errors.message}
                      </p>
                    )}
                  </div>

                  {/* Consent Checkbox */}
                  <div className="sp-ac-field">
                    <label className="sp-ac-consent-row">
                      <input
                        id="consent-checkbox"
                        name="consent"
                        type="checkbox"
                        required
                        checked={values.consent}
                        onChange={handleFieldChange('consent')}
                        aria-invalid={Boolean(errors.consent)}
                        className="sp-ac-consent-box"
                      />
                      <span className="sp-ac-body-sm">
                        I give permission to the SkillsPath team to contact me regarding my enquiry.{' '}
                        <span className="sp-ac-req" aria-hidden="true">*</span>
                      </span>
                    </label>
                    {errors.consent && (
                      <p id="consent-error" className="sp-ac-err-msg" role="alert">
                        {errors.consent}
                      </p>
                    )}
                  </div>

                  <div className="sp-ac-submit-row">
                    <p className="sp-ac-body-sm">
                      Fields marked with <span className="sp-ac-req">*</span> are required.
                    </p>
                    <button
                      id="submit-enquiry-btn"
                      type="submit"
                      disabled={status === 'submitting'}
                      className="sp-ac-btn sp-ac-btn--primary sp-ac-btn--xl"
                    >
                      {status === 'submitting' && (
                        <svg className="sp-ac-btn-ic sp-ac-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                          <path d="M12 3a9 9 0 1 0 9 9" />
                        </svg>
                      )}
                      <span>{status === 'submitting' ? 'Submitting...' : 'Submit Enquiry'}</span>
                    </button>
                  </div>
                </form>

                {isApiSession && myEnquiries.length > 0 && (
                  <div style={{ marginTop: '28px', paddingTop: '22px', borderTop: '1px solid rgba(203, 213, 225, 0.7)' }}>
                    <h3 className="sp-ac-title-md" style={{ marginBottom: '12px' }}>
                      My Submitted Support Enquiries
                    </h3>
                    <div style={{ display: 'grid', gap: '10px' }}>
                      {myEnquiries.slice(0, 5).map((item) => (
                        <div
                          key={item.referenceId}
                          style={{
                            padding: '12px 14px',
                            borderRadius: '12px',
                            background: '#F8FAFC',
                            border: '1px solid #E2E8F0',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', fontSize: '12.5px', fontWeight: 700 }}>
                            <span>{item.referenceId} · {item.subject}</span>
                            <span style={{ textTransform: 'uppercase', color: '#420093' }}>{item.status.replace(/_/g, ' ')}</span>
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748B', marginTop: '4px' }}>
                            Submitted {new Date(item.createdAt).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* BAND 3 – DARK NAVY INTERACTIVE SUPPORT ROUTING */}
        <section
          id="find-support"
          className="sp-ac-sec sp-ac-sec--navy"
          aria-labelledby="find-support-heading"
        >
          <div className="sp-ac-container">
            <div className="sp-ac-sec-head-row">
              <div style={{ maxWidth: '672px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span className="sp-ac-pill sp-ac-pill--navy-soft">How Can We Help?</span>
                <h2 id="find-support-heading" className="sp-ac-h2 sp-ac-h2--light">
                  Find the Right Support
                </h2>
              </div>
              <p className="sp-ac-body-md" style={{ color: '#cbd5e1', maxWidth: '448px' }}>
                Select a topic below to jump straight to the enquiry form with the matching category
                preselected.
              </p>
            </div>

            <div className="sp-ac-grid-4">
              {SUPPORT_ROUTING_CARDS.map((card) => (
                <button
                  key={card.title}
                  type="button"
                  onClick={() => handleSupportCardSelect(card.category)}
                  className="sp-ac-support-card sp-ac-card-anim"
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <span className="sp-ac-icon-badge sp-ac-icon-badge--sm sp-ac-icon-badge--solid">
                      <SupportIcon name={card.icon} />
                    </span>
                    <h3 className="sp-ac-title-md" style={{ color: '#f8fafc' }}>
                      {card.title}
                    </h3>
                    <p className="sp-ac-body-sm" style={{ color: '#cbd5e1' }}>
                      {card.description}
                    </p>
                  </div>
                  <span className="sp-ac-support-cta">
                    <span>Select &amp; Enquire</span>
                    <IconArrow />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* BAND 4 – ASYMMETRIC 4/8 FAQ SPLIT */}
        <section
          id="contact-faq"
          className="sp-ac-sec sp-ac-sec--surface"
          aria-labelledby="contact-faq-heading"
        >
          <div className="sp-ac-container">
            <div className="sp-ac-split-grid">
              <div className="sp-ac-col-4" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <span className="sp-ac-pill">Frequently Asked Questions</span>
                <h2 id="contact-faq-heading" className="sp-ac-h2">
                  Quick Answers to Common Questions
                </h2>
                <p className="sp-ac-body-md">
                  Explore quick answers on programme enquiries, admissions, fee options, and Smart
                  Campus access.
                </p>
                <a
                  href="#enquiry-form"
                  className="sp-ac-link-inline"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('enquiry-form');
                  }}
                >
                  <span>Still have a question? Send an enquiry</span>
                  <IconArrow />
                </a>
              </div>

              <div className="sp-ac-col-8 sp-ac-faq-list">
                {CONTACT_FAQS.map((item, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={item.q} className={`sp-ac-faq-item${isOpen ? ' is-open' : ''}`}>
                      <button
                        type="button"
                        className="sp-ac-faq-trigger"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                      >
                        <span>{item.q}</span>
                        <svg
                          className="sp-ac-faq-chev"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <polyline points="6 9 12 15 18 9" />
                        </svg>
                      </button>
                      {isOpen && (
                        <div className="sp-ac-faq-panel">
                          <p className="sp-ac-body-md">{item.a}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* BAND 5 – CONTAINED FINAL CTA CARD */}
        <section className="sp-ac-sec sp-ac-sec--low-plain" aria-labelledby="contact-final-cta-heading">
          <div className="sp-ac-container">
            <div className="sp-ac-cta-box">
              <div style={{ maxWidth: '672px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <h2 id="contact-final-cta-heading" className="sp-ac-h2 sp-ac-h2--light">
                  Let&apos;s Start a Conversation
                </h2>
                <p className="sp-ac-body-lg sp-ac-body-lg--light">
                  Whether you&apos;re exploring programmes or need admission guidance, we&apos;re
                  ready to help.
                </p>
              </div>
              <div style={{ flexShrink: 0 }}>
                <a
                  href="#enquiry-form"
                  className="sp-ac-btn sp-ac-btn--primary sp-ac-btn--xl"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('enquiry-form');
                  }}
                >
                  <span>Send an Enquiry</span>
                  <IconArrow direction="up" />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer variant="navy" />
    </div>
  );
}
