import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdmissionIcon } from './AdmissionIcons';

const TRACKING_CAPABILITIES = [
  {
    icon: 'edit_document',
    title: 'Submitted & Draft Applications',
    desc: 'Resume saved drafts or review past submissions anytime.',
  },
  {
    icon: 'fact_check',
    title: 'Live Application Status',
    desc: 'Follow each stage from submission to final decision.',
  },
  {
    icon: 'verified_user',
    title: 'Document Verification',
    desc: 'See which uploaded records are verified or need updates.',
  },
  {
    icon: 'mark_email_read',
    title: 'Admission Decisions',
    desc: 'Access institutional recommendations and final approvals.',
  },
  {
    icon: 'payments',
    title: 'Payment & Receipts',
    desc: 'Track tuition settlement verification and official receipts.',
  },
  {
    icon: 'how_to_reg',
    title: 'Confirmed Enrolments',
    desc: 'Unlock Smart Campus learner access once enrolled.',
  },
];

const SUPPORT_HIGHLIGHTS = [
  {
    icon: 'school',
    title: 'Programme & Eligibility Guidance',
    desc: 'Clarify entry qualifications, credit recognition, and study modes before you apply.',
  },
  {
    icon: 'folder_open',
    title: 'Document & Draft Assistance',
    desc: 'Get help preparing required transcripts, IDs, and supporting application records.',
  },
  {
    icon: 'info',
    title: 'Dedicated Admissions Response',
    desc: 'Receive clear, programme-specific guidance from our admissions team within 1 business day.',
  },
];

/**
 * Sections 8 & 9 – Application Tracking & Admission Support.
 * Balanced two-column layout with structured capability tiles, support
 * highlights, and scroll-reveal animations.
 */
export default function TrackingSupportSection({ trackingHref }) {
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
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="tracking-and-support"
      ref={sectionRef}
      className={`sh-adm-sec--surface sh-adm-ts-section${isVisible ? ' is-visible' : ''}`}
      aria-labelledby="tracking-support-heading"
    >
      <div className="sh-adm-container">
        <div className="sh-adm-ts-grid">
          {/* Left Card: Application Tracking */}
          <article className="sh-adm-ts-card sh-adm-ts-card--tracking">
            <div className="sh-adm-ts-card__accent" aria-hidden="true" />
            <div className="sh-adm-ts-card__main">
              <div className="sh-adm-ts-card__head">
                <span className="sh-adm-ts-badge sh-adm-ts-badge--indigo">
                  <span className="sh-adm-ts-badge__dot" aria-hidden="true" />
                  Application Tracking
                </span>
                <h2 id="tracking-support-heading" className="sh-adm-ts-card__title">
                  Stay Updated on Your Application
                </h2>
                <p className="sh-adm-ts-card__lead">
                  Follow your application from submission through document verification,
                  institution recommendation, final approval, and payment verification in your
                  Learner Portal.
                </p>
              </div>

              <div className="sh-adm-ts-cap-grid">
                {TRACKING_CAPABILITIES.map((cap) => (
                  <div key={cap.title} className="sh-adm-ts-cap-item">
                    <span className="sh-adm-ts-cap-icon" aria-hidden="true">
                      <AdmissionIcon name={cap.icon} />
                    </span>
                    <div>
                      <div className="sh-adm-ts-cap-title">{cap.title}</div>
                      <p className="sh-adm-ts-cap-desc">{cap.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="sh-adm-ts-card__foot">
              <Link to={trackingHref} className="sh-adm-ts-cta sh-adm-ts-cta--primary">
                <span className="sh-adm-ts-cta__shine" aria-hidden="true" />
                <span>Go to My Applications</span>
                <span className="sh-adm-ts-cta__arrow" aria-hidden="true">
                  <AdmissionIcon name="arrow_forward" />
                </span>
              </Link>
            </div>
          </article>

          {/* Right Card: Admission Support */}
          <article className="sh-adm-ts-card sh-adm-ts-card--support">
            <div className="sh-adm-ts-card__accent" aria-hidden="true" />
            <div className="sh-adm-ts-card__main">
              <div className="sh-adm-ts-card__head">
                <span className="sh-adm-ts-badge sh-adm-ts-badge--emerald">
                  <span className="sh-adm-ts-badge__dot" aria-hidden="true" />
                  Admission Support
                </span>
                <h3 className="sh-adm-ts-card__title">Need Guidance Before Applying?</h3>
                <p className="sh-adm-ts-card__lead">
                  Have questions about programmes, entry requirements, or the application
                  workflow? Our admissions advisors are ready to help you prepare with confidence.
                </p>
              </div>

              <div className="sh-adm-ts-support-list">
                {SUPPORT_HIGHLIGHTS.map((item) => (
                  <div key={item.title} className="sh-adm-ts-support-item">
                    <span className="sh-adm-ts-support-icon" aria-hidden="true">
                      <AdmissionIcon name={item.icon} />
                    </span>
                    <div>
                      <div className="sh-adm-ts-support-title">{item.title}</div>
                      <p className="sh-adm-ts-support-desc">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="sh-adm-ts-card__foot sh-adm-ts-card__foot--split">
              <a href="#enquiry-form" className="sh-adm-ts-cta sh-adm-ts-cta--navy">
                <span className="sh-adm-ts-cta__shine" aria-hidden="true" />
                <span>Submit an Enquiry</span>
                <span className="sh-adm-ts-cta__arrow" aria-hidden="true">
                  <AdmissionIcon name="arrow_forward" />
                </span>
              </a>
              <Link to="/contact" className="sh-adm-ts-cta sh-adm-ts-cta--outline">
                <span>Visit Contact Page</span>
              </Link>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
