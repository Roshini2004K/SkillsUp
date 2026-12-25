import { Link } from 'react-router-dom';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import AlumniPhoto from '../../components/AlumniPhoto';
import {
  ALUMNI_AUTHENTICITY_COMMITMENT,
  ALUMNI_ECOSYSTEM_PILLARS,
  ALUMNI_FUTURE_COMMUNITY,
  ALUMNI_HEADER,
  ALUMNI_PROGRESS_PILLARS,
  ALUMNI_STORIES,
  VERIFIED_ALUMNI_STORIES,
} from '../../data/alumni';
import '../../styles/faqAlumniPages.css';

export default function AlumniExperiencePage() {
  return (
    <div className="sp-pub-modern" style={{ minHeight: '100vh', background: '#ffffff' }}>
      <Header alwaysSolid />

      <main id="main-content" style={{ paddingTop: '76px' }}>
        {/* 1. HERO */}
        <section className="sp-alm-hero" aria-labelledby="alumni-hero-title">
          <div className="sp-pub-wrap">
            <div className="sp-alm-hero-grid">
              <div>
                <span className="sp-faq-eyebrow">{ALUMNI_HEADER.eyebrow}</span>
                <h1 id="alumni-hero-title">
                  Every Learning Journey Begins With an{' '}
                  <span className="sp-serif-accent">Opportunity.</span>
                </h1>
                <p className="sp-alm-hero-lead">{ALUMNI_HEADER.subtitle}</p>
                <div className="sp-alm-btn-row">
                  <Link to="/program" className="sp-alm-btn sp-alm-btn--primary">
                    Explore Programmes →
                  </Link>
                  <Link to="/admissions" className="sp-alm-btn sp-alm-btn--outline">
                    How Admissions Work
                  </Link>
                </div>
              </div>

              <aside className="sp-alm-hero-card" aria-label="SkillsPath Academic Ecosystem">
                <div className="sp-alm-hero-card-eyebrow">2. The SkillsPath Learning Experience</div>
                <h2>Designed for clarity across every qualification level</h2>
                <p>
                  Whether you are starting an undergraduate degree, advancing with a postgraduate
                  programme, or completing a focused diploma or certificate, every step on
                  SkillsPath is 100% online and verifiable.
                </p>
                <ul className="sp-alm-hero-pillars">
                  <li>
                    <span className="sp-alm-dot" aria-hidden="true" />
                    <span>Undergraduate, Postgraduate, Diplomas &amp; Certificates</span>
                  </li>
                  <li>
                    <span className="sp-alm-dot" aria-hidden="true" />
                    <span>Multiple academic disciplines &amp; offering institutions</span>
                  </li>
                  <li>
                    <span className="sp-alm-dot" aria-hidden="true" />
                    <span>Payment verification before confirmed enrolment</span>
                  </li>
                  <li>
                    <span className="sp-alm-dot" aria-hidden="true" />
                    <span>My Learning access unlocked upon enrolment confirmation</span>
                  </li>
                </ul>
              </aside>
            </div>
          </div>
        </section>

        {/* 2. SAMPLE ALUMNI PROFILES */}
        <section className="sp-alm-section sp-alm-section--cream" aria-labelledby="sample-alumni-heading">
          <div className="sp-pub-wrap">
            <div className="sp-alm-sec-head">
              <span className="sp-faq-eyebrow">Sample Alumni Profiles</span>
              <h2 id="sample-alumni-heading">
                Meet our <span className="sp-serif-accent">learner community</span>
              </h2>
              <p>
                Sample alumni profile previews illustrating how learners across postgraduate and
                professional pathways experience 100% online study on SkillsPath.
              </p>
            </div>

            <div className="sp-alm-grid-4">
              {ALUMNI_STORIES.map((story) => (
                <article key={story.id} className="sp-alm-profile-card">
                  <div className="sp-alm-profile-media">
                    <AlumniPhoto
                      src={story.photo}
                      alt={story.alt}
                      initials={story.initials}
                      tone={story.tone}
                      objectPosition={story.photoPosition}
                    />
                    <span className="sp-alm-profile-badge">{story.badge}</span>
                  </div>

                  <div className="sp-alm-profile-body">
                    <div>
                      <h3>{story.name}</h3>
                      <p className="sp-alm-profile-role">{story.role}</p>
                      <blockquote className="sp-alm-profile-quote">
                        &ldquo;{story.quote}&rdquo;
                      </blockquote>
                    </div>

                    <div className="sp-alm-profile-foot">
                      <span>{story.outcome}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 3, 4, 5. DISCOVERY, GUIDED ADMISSIONS & ONLINE LEARNING */}
        <section className="sp-alm-section" aria-labelledby="ecosystem-heading">
          <div className="sp-pub-wrap">
            <div className="sp-alm-sec-head">
              <span className="sp-faq-eyebrow">The SkillsPath Ecosystem</span>
              <h2 id="ecosystem-heading">
                From programme discovery to <span className="sp-serif-accent">My Learning</span>
              </h2>
              <p>
                Three connected stages define the SkillsPath learner experience across all
                academic fields and partner institutions.
              </p>
            </div>

            <div className="sp-alm-grid-3">
              {ALUMNI_ECOSYSTEM_PILLARS.map((pillar) => (
                <article key={pillar.id} className="sp-alm-card">
                  <div>
                    <span className="sp-alm-card-num">{pillar.num}</span>
                    <h3>{pillar.title}</h3>
                    <p>{pillar.description}</p>
                  </div>
                  <div style={{ paddingTop: '12px', borderTop: '1px solid rgba(16, 24, 47, 0.08)' }}>
                    <div
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: 'var(--sp-brand-purple)',
                        marginBottom: '8px',
                      }}
                    >
                      {pillar.meta}
                    </div>
                    <Link to={pillar.href} className="sp-faq-related-link">
                      {pillar.linkLabel} →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 6. ACADEMIC PROGRESS & VERIFIED ACHIEVEMENTS */}
        <section className="sp-alm-section sp-alm-section--navy" aria-labelledby="progress-heading">
          <div className="sp-pub-wrap">
            <div className="sp-alm-sec-head">
              <span
                className="sp-faq-eyebrow"
                style={{ background: 'rgba(220, 197, 239, 0.14)', color: '#dcc5ef' }}
              >
                Academic Integrity
              </span>
              <h2 id="progress-heading">Academic Progress &amp; Verified Achievements</h2>
              <p>
                Every milestone on SkillsPath is grounded in real enrolment records, structured
                online study, and transparent credential verification.
              </p>
            </div>

            <div className="sp-alm-grid-2">
              {ALUMNI_PROGRESS_PILLARS.map((item) => (
                <article key={item.id} className="sp-alm-card sp-alm-card--dark">
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 7. COMMITMENT TO AUTHENTIC GRADUATE STORIES */}
        <section className="sp-alm-section sp-alm-section--cream" aria-labelledby="authentic-heading">
          <div className="sp-pub-wrap">
            <div className="sp-alm-authentic-banner">
              <div>
                <span className="sp-alm-authentic-tag">
                  {ALUMNI_AUTHENTICITY_COMMITMENT.badge}
                </span>
                <h2
                  id="authentic-heading"
                  style={{ margin: '0 0 12px', fontSize: 'clamp(1.45rem, 2.5vw, 2rem)', fontWeight: 800 }}
                >
                  {ALUMNI_AUTHENTICITY_COMMITMENT.title}
                </h2>
                <p style={{ margin: 0, lineHeight: 1.65, color: 'var(--sp-brand-muted)' }}>
                  {ALUMNI_AUTHENTICITY_COMMITMENT.body}
                </p>
              </div>

              <div className="sp-alm-card" style={{ background: 'var(--sp-brand-cream)' }}>
                <div>
                  <span className="sp-faq-item-cat">
                    {ALUMNI_AUTHENTICITY_COMMITMENT.statusLabel}
                  </span>
                  <h3 style={{ marginTop: '6px' }}>
                    {ALUMNI_AUTHENTICITY_COMMITMENT.statusValue}
                  </h3>
                  <p>
                    {VERIFIED_ALUMNI_STORIES.length > 0
                      ? `${VERIFIED_ALUMNI_STORIES.length} verified alumni stories published.`
                      : 'Verified graduate stories will appear here as cohorts complete their programmes and grant publication consent.'}
                  </p>
                </div>
                <Link to="/verify" className="sp-faq-related-link" style={{ alignSelf: 'flex-start' }}>
                  Visit Certificate Verification →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 8. FUTURE ALUMNI COMMUNITY */}
        <section className="sp-alm-section" aria-labelledby="community-heading">
          <div className="sp-pub-wrap">
            <div className="sp-alm-sec-head">
              <span className="sp-faq-eyebrow">{ALUMNI_FUTURE_COMMUNITY.eyebrow}</span>
              <h2 id="community-heading">{ALUMNI_FUTURE_COMMUNITY.title}</h2>
              <p>{ALUMNI_FUTURE_COMMUNITY.subtitle}</p>
            </div>

            <div className="sp-alm-grid-3">
              {ALUMNI_FUTURE_COMMUNITY.items.map((item) => (
                <article key={item.title} className="sp-alm-card">
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 9. EXPLORE PROGRAMMES CTA */}
        <section className="sp-alm-section" style={{ paddingTop: 0 }} aria-label="Explore Programmes">
          <div className="sp-pub-wrap">
            <div className="sp-alm-cta-box">
              <div>
                <h2>Explore 100% online programmes across all disciplines</h2>
                <p>
                  Compare qualification levels, academic fields, offering institutions, and
                  published tuition fees to find the right learning path for your goals.
                </p>
              </div>
              <div className="sp-alm-btn-row">
                <Link to="/program" className="sp-alm-btn sp-alm-btn--light">
                  Explore Programmes →
                </Link>
                <Link to="/courses" className="sp-alm-btn sp-alm-btn--ghost-light">
                  Browse Full Catalogue
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer variant="navy" />
    </div>
  );
}
