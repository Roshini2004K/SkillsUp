import { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import LeadForm from '../components/LeadForm';
import { InnerPageBanner, OrangeCtaStrip } from '../components/InnerPageParts';
import { submitContact } from '../api/leads';
import { CONTACT_INFO } from '../data/contact';
import '../styles/innerPages.css';

function validateContact(values) {
  const errors = {};
  if (values.name.trim().length < 2) {
    errors.name = 'Please enter your full name (at least 2 characters).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (values.subject.trim().length < 3) {
    errors.subject = 'Please enter a brief subject (at least 3 characters).';
  }
  if (values.message.trim().length < 10) {
    errors.message = 'Please enter a message (at least 10 characters).';
  }
  return errors;
}

const CONTACT_FAQS = [
  {
    q: 'How soon does the admissions team respond after submitting this form?',
    a: 'Every message submitted here is stored in MySQL with a unique reference ID (MSG-...). Advisor callback response SLAs are [PLACEHOLDER] while live admissions desk schedules are finalised.',
  },
  {
    q: 'Can I book an eligibility check before paying any tuition fee?',
    a: 'Yes. Submit the Contact form or the Advisor Call-Back wizard below with your preferred MBA or Postgraduate Diploma track to discuss prerequisites first.',
  },
  {
    q: 'Are WhatsApp or toll-free helpline numbers active right now?',
    a: CONTACT_INFO.whatsappFallbackNote,
  },
  {
    q: 'How do international learners view fees in local currency?',
    a: 'You can switch your country in the Learner Portal or Student Profile, and our central static pricing configuration displays INR, USD, GBP, AED, EUR, SGD, AUD, or CAD.',
  },
];

export default function ContactPage() {
  const [values, setValues] = useState({ name: '', email: '', subject: '', message: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [submitError, setSubmitError] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setValues((prev) => ({ ...prev, [field]: value }));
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

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (status === 'submitting') return;

    const validationErrors = validateContact(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setStatus('submitting');
    setSubmitError('');
    try {
      const response = await submitContact({
        name: values.name.trim(),
        email: values.email.trim(),
        subject: values.subject.trim(),
        message: values.message.trim(),
      });
      setReceipt(response);
      setStatus('success');
      setValues({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setStatus('error');
      setSubmitError(err?.message || 'Unable to send your message. Please try again.');
    }
  };

  return (
    <div className="sp-shell sp-ip-root">
      <Header alwaysSolid />

      <main id="main-content" className="sp-ip-enter">
        <InnerPageBanner
          headingId="contact-banner-heading"
          breadcrumbs={[{ label: 'Contact Us' }]}
          title="Talk directly with our admissions & student support team"
          lead="Ask about programme eligibility, tuition schedules across currencies, or cohort start dates using our verified PHP and MySQL enquiry portal."
          primaryCta={{ label: 'Send us a message', href: '#contact-form-section' }}
          secondaryCta={{ label: 'Request advisor callback', href: '#advisor-callback-section' }}
        />

        {/* Section 1 (White): Contact Form + Contact Cards */}
        <section
          id="contact-form-section"
          className="sp-ip-sec sp-ip-sec--white"
          aria-labelledby="contact-form-heading"
        >
          <div className="sp-ip-container sp-ip-contact-layout">
            {/* Left: Contact Form */}
            <div className="sp-ip-card">
              <span className="sp-ip-eyebrow">Direct Message</span>
              <h2 id="contact-form-heading" className="sp-ip-h2">
                Send a message
              </h2>
              <p className="sp-ip-sub" style={{ marginBottom: 22 }}>
                Your message is validated and persisted in our MySQL support queue via{' '}
                <code>POST /api/contact.php</code>.
              </p>

              {status === 'success' && receipt ? (
                <div className="ls-form-success sp-ip-alert sp-ip-alert--ok" role="status" aria-live="polite">
                  <h3 style={{ margin: '0 0 8px', fontSize: '1.2rem' }}>Message submitted</h3>
                  <p style={{ margin: '0 0 16px' }}>
                    Your message has been recorded in our support queue. Reference ID:{' '}
                    <strong>{receipt.referenceId || receipt.localReferenceId}</strong>.
                  </p>
                  <button
                    type="button"
                    className="sp-ip-btn sp-ip-btn--outline sp-ip-btn--sm"
                    onClick={() => {
                      setStatus('idle');
                      setReceipt(null);
                    }}
                  >
                    <span>Send another message</span>
                    <span className="sp-ip-arrow" aria-hidden="true">
                      →
                    </span>
                  </button>
                </div>
              ) : (
                <form className="sp-ip-form-grid" onSubmit={handleSubmit} noValidate>
                  <div>
                    <label htmlFor="contact-name" className="sp-ip-label">
                      Full Name
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      value={values.name}
                      onChange={handleChange('name')}
                      placeholder="e.g., Ananya Sharma"
                      aria-invalid={Boolean(errors.name)}
                      className={`sp-ip-input${errors.name ? ' is-invalid' : ''}`}
                    />
                    {errors.name && (
                      <div className="sp-ip-err" role="alert">
                        {errors.name}
                      </div>
                    )}
                  </div>

                  <div>
                    <label htmlFor="contact-email" className="sp-ip-label">
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      value={values.email}
                      onChange={handleChange('email')}
                      placeholder="ananya@example.com"
                      aria-invalid={Boolean(errors.email)}
                      className={`sp-ip-input${errors.email ? ' is-invalid' : ''}`}
                    />
                    {errors.email && (
                      <div className="sp-ip-err" role="alert">
                        {errors.email}
                      </div>
                    )}
                  </div>

                  <div>
                    <label htmlFor="contact-subject" className="sp-ip-label">
                      Subject
                    </label>
                    <input
                      id="contact-subject"
                      name="subject"
                      type="text"
                      value={values.subject}
                      onChange={handleChange('subject')}
                      placeholder="Admissions eligibility, syllabus, or fee schedule"
                      aria-invalid={Boolean(errors.subject)}
                      className={`sp-ip-input${errors.subject ? ' is-invalid' : ''}`}
                    />
                    {errors.subject && (
                      <div className="sp-ip-err" role="alert">
                        {errors.subject}
                      </div>
                    )}
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="sp-ip-label">
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={5}
                      value={values.message}
                      onChange={handleChange('message')}
                      placeholder="Tell us which programme interests you and any questions you have..."
                      aria-invalid={Boolean(errors.message)}
                      className={`sp-ip-textarea${errors.message ? ' is-invalid' : ''}`}
                    />
                    {errors.message && (
                      <div className="sp-ip-err" role="alert">
                        {errors.message}
                      </div>
                    )}
                  </div>

                  {status === 'error' && submitError && (
                    <div className="sp-ip-alert sp-ip-alert--err" role="alert">
                      {submitError}
                    </div>
                  )}

                  <div>
                    <button
                      type="submit"
                      className="sp-ip-btn sp-ip-btn--primary"
                      disabled={status === 'submitting'}
                    >
                      <span>{status === 'submitting' ? 'Sending message...' : 'Submit message'}</span>
                      <span className="sp-ip-arrow" aria-hidden="true">
                        →
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Right: Contact Cards */}
            <aside style={{ display: 'grid', gap: 18 }} aria-label="Contact channels">
              <article className="sp-ip-card sp-ip-card--tint">
                <span className="sp-ip-tag sp-ip-tag--purple">Admissions Email</span>
                <h3 style={{ margin: '12px 0 6px', fontSize: '1.15rem', fontWeight: 800 }}>
                  Academic &amp; Admissions Desk
                </h3>
                <p style={{ margin: '0 0 10px', color: 'var(--sp-ip-muted)', fontSize: 14 }}>
                  {CONTACT_INFO.emailLabel}
                </p>
                <a
                  href={CONTACT_INFO.emailHref}
                  className="sp-ip-btn sp-ip-btn--outline sp-ip-btn--sm"
                >
                  <span>{CONTACT_INFO.email}</span>
                  <span className="sp-ip-arrow" aria-hidden="true">
                    →
                  </span>
                </a>
              </article>

              <article className="sp-ip-card">
                <span className="sp-ip-tag sp-ip-tag--orange">Advisory Helpline</span>
                <h3 style={{ margin: '12px 0 6px', fontSize: '1.15rem', fontWeight: 800 }}>
                  Counselling &amp; Phone Hours
                </h3>
                <p style={{ margin: '0 0 8px', color: 'var(--sp-ip-muted)', fontSize: 14 }}>
                  Phone: <span className="sp-ip-placeholder-val">[PLACEHOLDER]</span> ({CONTACT_INFO.phoneLabel})
                </p>
                <p style={{ margin: 0, color: 'var(--sp-ip-muted)', fontSize: 14 }}>
                  Support window: <span className="sp-ip-placeholder-val">[PLACEHOLDER]</span>
                </p>
              </article>

              <article className="sp-ip-card">
                <span className="sp-ip-tag sp-ip-tag--pink">WhatsApp &amp; Campus</span>
                <h3 style={{ margin: '12px 0 6px', fontSize: '1.15rem', fontWeight: 800 }}>
                  {CONTACT_INFO.whatsappLabel}
                </h3>
                <p style={{ margin: '0 0 12px', color: 'var(--sp-ip-muted)', fontSize: 14, lineHeight: 1.6 }}>
                  {CONTACT_INFO.whatsappFallbackNote}
                </p>
                <Link to="/verify" className="sp-ip-btn sp-ip-btn--outline sp-ip-btn--sm">
                  <span>Verify a certificate</span>
                  <span className="sp-ip-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </article>
            </aside>
          </div>
        </section>

        {/* Section 2 (Lavender): Advisor Callback Wizard */}
        <section
          id="advisor-callback-section"
          className="sp-ip-sec sp-ip-sec--lavender"
          aria-labelledby="advisor-wizard-h"
        >
          <div className="sp-ip-container">
            <div className="sp-ip-sec-head">
              <div>
                <span className="sp-ip-eyebrow">Guided Enrolment Help</span>
                <h2 id="advisor-wizard-h" className="sp-ip-h2">
                  Schedule an admissions callback
                </h2>
                <p className="sp-ip-sub">
                  Pick your preferred programme and time slot; requests save directly to our MySQL
                  leads table via <code>POST /api/leads.php</code>.
                </p>
              </div>
            </div>

            <div className="sp-ip-card" style={{ padding: '12px' }}>
              <LeadForm />
            </div>
          </div>
        </section>

        {/* Section 3 (White): Contact & Admissions FAQ Accordion */}
        <section className="sp-ip-sec sp-ip-sec--white" aria-labelledby="contact-faq-h">
          <div className="sp-ip-container">
            <div className="sp-ip-sec-head">
              <div>
                <span className="sp-ip-eyebrow">Quick Answers</span>
                <h2 id="contact-faq-h" className="sp-ip-h2">
                  Frequently asked questions
                </h2>
                <p className="sp-ip-sub">
                  Common questions before submitting an application or speaking with an advisor.
                </p>
              </div>
              <Link to="/faq" className="sp-ip-btn sp-ip-btn--outline">
                <span>All FAQs</span>
                <span className="sp-ip-arrow" aria-hidden="true">
                  →
                </span>
              </Link>
            </div>

            <div className="sp-ip-accordion">
              {CONTACT_FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className={`sp-ip-acc-item${isOpen ? ' is-open' : ''}`}
                  >
                    <button
                      type="button"
                      className="sp-ip-acc-trigger"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    >
                      <span>{item.q}</span>
                      <span aria-hidden="true" style={{ fontSize: 20, color: 'var(--sp-ip-purple)' }}>
                        {isOpen ? '−' : '+'}
                      </span>
                    </button>
                    <div className="sp-ip-acc-panel">
                      <div className="sp-ip-acc-body">
                        <div className="sp-ip-acc-inner">{item.a}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <OrangeCtaStrip
          title="Looking for detailed syllabus and semester timelines?"
          subtitle="Explore our 10 sample MBA and PG Diploma programmes with side-by-side comparison."
          primaryCta={{ label: 'Explore programmes', to: '/courses' }}
          secondaryCta={{ label: 'View admissions process', to: '/admissions' }}
        />
      </main>

      <Footer variant="navy" />
    </div>
  );
}
