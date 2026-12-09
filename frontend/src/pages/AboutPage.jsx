import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { InnerPageBanner, OrangeCtaStrip } from '../components/InnerPageParts';
import { ABOUT_CONTENT } from '../data/about';
import { PROGRAMS, PROGRAM_UNIVERSITIES } from '../data/programs';
import '../styles/innerPages.css';

const ABOUT_INDICATORS = [
  {
    label: 'Programmes in sample catalog',
    value: `${PROGRAMS.length} Tracks`,
    note: '6 MBA degrees & 4 PG Diplomas',
    tone: 'sp-ip-tag--purple',
  },
  {
    label: 'Partner institutions',
    value: `${PROGRAM_UNIVERSITIES.length} Institutions`,
    note: 'Sample academic partner directory',
    tone: 'sp-ip-tag--green',
  },
  {
    label: 'Alumni & graduate outcomes',
    value: '[PLACEHOLDER]',
    note: 'Verified career figures pending official release',
    tone: 'sp-ip-tag--pink',
  },
  {
    label: 'Active cohort rating',
    value: '[PLACEHOLDER]',
    note: 'Learner satisfaction metric pending audit',
    tone: 'sp-ip-tag--orange',
  },
];

const MODEL_STAGES = [
  {
    step: '01',
    badge: 'Live Classes',
    title: 'Weekend & evening faculty sessions',
    body: 'Scheduled interactive instruction structured so working professionals stay consistent without pausing employment.',
  },
  {
    step: '02',
    badge: 'LearnSpace',
    title: 'On-demand recorded library',
    body: 'Every live lecture is indexed with reading notes and slides for flexible weekday revision.',
  },
  {
    step: '03',
    badge: 'Case Labs',
    title: 'Applied domain capstones',
    body: 'Learners apply strategy, finance, marketing, analytics, or cloud tools to real workplace briefs.',
  },
  {
    step: '04',
    badge: 'Mentorship',
    title: 'Portfolio & panel feedback',
    body: 'Structured mentor reviews refine deliverables before final capstone defence and career preparation.',
  },
];

export default function AboutPage() {
  return (
    <div className="sp-shell sp-ip-root">
      <Header alwaysSolid />

      <main id="main-content" className="sp-ip-enter">
        <InnerPageBanner
          headingId="about-banner-heading"
          breadcrumbs={[{ label: 'About Us' }]}
          title={ABOUT_CONTENT.title}
          lead={ABOUT_CONTENT.subtitle}
          primaryCta={{ label: 'Browse all programmes', to: '/courses' }}
          secondaryCta={{ label: 'Speak with an advisor', to: '/contact' }}
        />

        {/* Section 1 (White): Vision, Mission & Platform Indicators */}
        <section className="sp-ip-sec sp-ip-sec--white" aria-labelledby="about-mission-h">
          <div className="sp-ip-container">
            <div className="sp-ip-sec-head">
              <div>
                <span className="sp-ip-eyebrow">Purpose &amp; Standards</span>
                <h2 id="about-mission-h" className="sp-ip-h2">
                  Built for working learners who expect clarity
                </h2>
                <p className="sp-ip-sub">{ABOUT_CONTENT.overviewParagraphs[0]}</p>
              </div>
            </div>

            <div className="sp-ip-grid-2" style={{ marginBottom: 28 }}>
              <article className="sp-ip-card">
                <span className="sp-ip-tag sp-ip-tag--purple">{ABOUT_CONTENT.vision.label}</span>
                <h3 style={{ margin: '14px 0 10px', fontSize: '1.35rem', fontWeight: 800 }}>
                  {ABOUT_CONTENT.vision.title}
                </h3>
                <p style={{ margin: 0, color: 'var(--sp-ip-muted)', lineHeight: 1.65 }}>
                  {ABOUT_CONTENT.vision.body}
                </p>
              </article>

              <article className="sp-ip-card">
                <span className="sp-ip-tag sp-ip-tag--green">{ABOUT_CONTENT.mission.label}</span>
                <h3 style={{ margin: '14px 0 10px', fontSize: '1.35rem', fontWeight: 800 }}>
                  {ABOUT_CONTENT.mission.title}
                </h3>
                <p style={{ margin: 0, color: 'var(--sp-ip-muted)', lineHeight: 1.65 }}>
                  {ABOUT_CONTENT.mission.body}
                </p>
              </article>
            </div>

            <div className="sp-ip-grid-4">
              {ABOUT_INDICATORS.map((item) => (
                <article key={item.label} className="sp-ip-card sp-ip-card--tint">
                  <span className={`sp-ip-tag ${item.tone}`}>{item.label}</span>
                  <div style={{ marginTop: 14, fontSize: '1.4rem', fontWeight: 800 }}>
                    {item.value === '[PLACEHOLDER]' ? (
                      <span className="sp-ip-placeholder-val">[PLACEHOLDER]</span>
                    ) : (
                      item.value
                    )}
                  </div>
                  <p style={{ margin: '8px 0 0', fontSize: 13.5, color: 'var(--sp-ip-muted)' }}>
                    {item.note}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Section 2 (Lavender): Learning Model & Delivery Formats */}
        <section className="sp-ip-sec sp-ip-sec--lavender" aria-labelledby="about-model-h">
          <div className="sp-ip-container">
            <div className="sp-ip-sec-head">
              <div>
                <span className="sp-ip-eyebrow">{ABOUT_CONTENT.learningModel.eyebrow}</span>
                <h2 id="about-model-h" className="sp-ip-h2">
                  {ABOUT_CONTENT.learningModel.title}
                </h2>
                <p className="sp-ip-sub">{ABOUT_CONTENT.learningModel.subtitle}</p>
              </div>
              <Link to="/program" className="sp-ip-btn sp-ip-btn--outline">
                <span>View study overview</span>
                <span className="sp-ip-arrow" aria-hidden="true">
                  →
                </span>
              </Link>
            </div>

            <div className="sp-ip-grid-4">
              {MODEL_STAGES.map((stage) => (
                <article key={stage.step} className="sp-ip-card">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 14,
                    }}
                  >
                    <span className="sp-ip-tag sp-ip-tag--purple">{stage.badge}</span>
                    <strong style={{ fontSize: 18, color: 'var(--sp-ip-purple)' }}>{stage.step}</strong>
                  </div>
                  <h3 style={{ margin: '0 0 8px', fontSize: '1.12rem', fontWeight: 800 }}>
                    {stage.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: 14, color: 'var(--sp-ip-muted)', lineHeight: 1.6 }}>
                    {stage.body}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Section 3 (White): Partner Universities & Learner Commitment */}
        <section className="sp-ip-sec sp-ip-sec--white" aria-labelledby="about-partners-h">
          <div className="sp-ip-container">
            <div className="sp-ip-sec-head">
              <div>
                <span className="sp-ip-eyebrow">{ABOUT_CONTENT.partnerships.eyebrow}</span>
                <h2 id="about-partners-h" className="sp-ip-h2">
                  {ABOUT_CONTENT.partnerships.title}
                </h2>
                <p className="sp-ip-sub">{ABOUT_CONTENT.partnerships.subtitle}</p>
              </div>
              <Link to="/universities" className="sp-ip-btn sp-ip-btn--primary">
                <span>University directory</span>
                <span className="sp-ip-arrow" aria-hidden="true">
                  →
                </span>
              </Link>
            </div>

            <div className="sp-ip-grid-3" style={{ marginBottom: 40 }}>
              {ABOUT_CONTENT.partnerships.institutions.map((inst) => (
                <article key={inst.name} className="sp-ip-card">
                  <span className="sp-ip-tag sp-ip-tag--green">{inst.formats}</span>
                  <h3 style={{ margin: '12px 0 8px', fontSize: '1.2rem', fontWeight: 800 }}>
                    {inst.name}
                  </h3>
                  <p style={{ margin: '0 0 14px', fontSize: 14, color: 'var(--sp-ip-muted)' }}>
                    {inst.courseCount} {inst.courseCount === 1 ? 'programme' : 'programmes'} ·{' '}
                    {inst.fields.join(', ')}
                  </p>
                  <Link
                    to={`/courses?q=${encodeURIComponent(inst.name)}`}
                    className="sp-ip-btn sp-ip-btn--outline sp-ip-btn--sm"
                  >
                    <span>View courses</span>
                    <span className="sp-ip-arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                </article>
              ))}
            </div>

            <h3 style={{ margin: '0 0 18px', fontSize: '1.45rem', fontWeight: 800 }}>
              {ABOUT_CONTENT.commitment.title}
            </h3>
            <div className="sp-ip-grid-2">
              {ABOUT_CONTENT.commitment.points.map((point) => (
                <article key={point.title} className="sp-ip-card sp-ip-card--tint">
                  <h4 style={{ margin: '0 0 8px', fontSize: '1.08rem', fontWeight: 800 }}>
                    {point.title}
                  </h4>
                  <p style={{ margin: 0, fontSize: 14.5, color: 'var(--sp-ip-muted)', lineHeight: 1.6 }}>
                    {point.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <OrangeCtaStrip
          title="Compare degrees or speak directly with an academic advisor"
          subtitle="Browse 10 MBA and PG Diploma programmes or ask about eligibility and cohort dates."
          primaryCta={{ label: 'Explore all programmes', to: '/courses' }}
          secondaryCta={{ label: 'Contact admissions', to: '/contact' }}
        />
      </main>

      <Footer variant="navy" />
    </div>
  );
}
