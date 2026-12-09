import { Link } from 'react-router-dom';
import Card from '../components/Card';
import CertificateCard from '../components/CertificateCard';
import Footer from '../components/Footer';
import LeadForm from '../components/LeadForm';
import Header from '../components/Header';
import Section from '../components/Section';
import SectionHeader from '../components/SectionHeader';
import { ADVISOR_SECTION, DEGREE_VALIDITY, SAMPLE_CERTIFICATE } from '../data/degree';

function FeatureIcon({ name }) {
  const base = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.9',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  };

  if (name === 'globe') {
    return (
      <svg {...base}>
        <circle cx="12" cy="12" r="9" />
        <path d="M3.5 9.5h17M3.5 14.5h17" />
        <path d="M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18" />
      </svg>
    );
  }
  if (name === 'shield') {
    return (
      <svg {...base}>
        <path d="M12 3l7.5 3v5.8c0 4.6-3.1 7.6-7.5 9.2-4.4-1.6-7.5-4.6-7.5-9.2V6L12 3z" />
        <path d="M8.8 12.2l2.2 2.2 4.4-4.6" />
      </svg>
    );
  }
  return (
    <svg {...base}>
      <path d="M3 20h18" />
      <path d="M5 20V9l7-4.5L19 9v11" />
      <path d="M9 20v-4.5a3 3 0 0 1 6 0V20" />
      <path d="M9 11h.01M15 11h.01M12 9h.01" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5.2 20l1-3.5A8 8 0 1 1 20 11.5a8 8 0 0 1-8 8 8.3 8.3 0 0 1-3.4-.7L5.2 20z" />
      <path d="M9.2 11.5h.01M12 11.5h.01M14.8 11.5h.01" />
    </svg>
  );
}

export default function DegreePage({ onNavigate, selectedProgramTitle = '' }) {
  return (
    <div className="ls-page ls-page--aurora">
      <div className="ls-aurora-bg" aria-hidden="true">
        <span className="ls-aurora-grid" />
        <span className="ls-aurora-orb ls-aurora-orb--violet" />
        <span className="ls-aurora-orb ls-aurora-orb--cyan" />
        <span className="ls-aurora-orb ls-aurora-orb--pink" />
      </div>

      <Header alwaysSolid />

      <main id="main-content" className="ls-main">
        {/* SECTION 1: DEGREE VALIDITY */}
        <Section id="validity" ariaLabelledBy="degree-validity-heading" className="ls-sec--aurora-hero">
          <div className="ls-two-col ls-two-col--validity">
            <div className="ls-validity-copy">
              <SectionHeader
                variant="aurora"
                as="h1"
                headingId="degree-validity-heading"
                eyebrow={DEGREE_VALIDITY.pill}
                title={DEGREE_VALIDITY.title}
                subtitle={DEGREE_VALIDITY.subtitle}
              />

              <div className="ls-feature-stack">
                {DEGREE_VALIDITY.features.map((item, idx) => (
                  <Card
                    key={item.id}
                    as="article"
                    variant="glass"
                    className="ls-feature-card ls-stagger-item"
                    style={{ '--stagger': `${idx * 90}ms` }}
                  >
                    <span className={`ls-icon-tile ls-icon-tile--${item.tone}`} aria-hidden="true">
                      <FeatureIcon name={item.icon} />
                    </span>
                    <div className="ls-feature-body">
                      <h2 className="ls-feature-title">{item.title}</h2>
                      <p className="ls-feature-desc">{item.description}</p>
                    </div>
                  </Card>
                ))}
              </div>

              <div style={{ marginTop: 22 }}>
                <Link to="/verify" className="ls-btn ls-btn--gradient">
                  Verify a Certificate ID →
                </Link>
              </div>
            </div>

            <div className="ls-validity-visual">
              <CertificateCard certificate={SAMPLE_CERTIFICATE} />
            </div>
          </div>
        </Section>

        {/* SECTION 2: TALK TO AN ADVISOR */}
        <Section id="contact" ariaLabelledBy="advisor-heading" className="ls-sec--advisor">
          <div className="ls-two-col ls-two-col--advisor">
            <div className="ls-advisor-copy">
              <div className="ls-aurora-pill">
                <span className="ls-gold-dot" aria-hidden="true" />
                <span>{ADVISOR_SECTION.pill}</span>
              </div>

              <h2 id="advisor-heading" className="ls-advisor-title">
                {ADVISOR_SECTION.titleStart}
                <span className="ls-gradient-text">{ADVISOR_SECTION.titleAccent}</span>
              </h2>

              <p className="ls-sec-sub">{ADVISOR_SECTION.subtitle}</p>

              <ul className="ls-advisor-points">
                {ADVISOR_SECTION.highlights.map((point) => (
                  <li key={point}>
                    <span className="ls-point-dot" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="ls-advisor-actions">
                {ADVISOR_SECTION.whatsappAvailable && ADVISOR_SECTION.whatsappHref ? (
                  <a
                    href={ADVISOR_SECTION.whatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className="ls-btn ls-btn--whatsapp"
                  >
                    <ChatIcon />
                    <span>{ADVISOR_SECTION.whatsappLabel}</span>
                  </a>
                ) : (
                  <p className="ls-sec-sub" style={{ fontSize: '13.5px', fontStyle: 'italic' }}>
                    {ADVISOR_SECTION.whatsappFallbackNote}
                  </p>
                )}
              </div>
            </div>

            <div className="ls-advisor-form-wrap">
              <LeadForm content={ADVISOR_SECTION} defaultProgram={selectedProgramTitle} />
            </div>
          </div>
        </Section>
      </main>

      <Footer variant="navy" onNavigate={onNavigate} />
    </div>
  );
}
