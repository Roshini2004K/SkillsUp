import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import HeroCarousel from '../components/HeroCarousel';
import TrustBar from '../components/TrustBar';
import TrendingCoursesSection from '../components/TrendingCoursesSection';
import Programs from './Programs';
import AdvantageSection from '../components/AdvantageSection';
import JourneySection from '../components/JourneySection';
import AdmissionsSection from '../components/AdmissionsSection';
import AlumniCard from '../components/AlumniCard';
import Section from '../components/Section';
import SectionHeader from '../components/SectionHeader';
import StatsPanel from '../components/StatsPanel';
import Footer from '../components/Footer';
import { ADVANTAGE_FEATURES } from '../data/advantageFeatures';
import { ALUMNI_HEADER, ALUMNI_STORIES } from '../data/alumni';
import { PROGRAM_STATS, STATS_HEADER } from '../data/stats';
import '../styles/homepage.css';

export default function HomePage() {
  const navigate = useNavigate();

  const handleApplyProgram = (program) => {
    navigate(
      program?.slug ? `/apply?course=${encodeURIComponent(program.slug)}` : '/apply'
    );
  };

  return (
    <>
      <Header alwaysSolid variant="home" />

      <main id="top" className="su-home">
        {/* 1. Hero section & rotating images + recognition strip */}
        <HeroCarousel variant="editorial" />
        <TrustBar />

        {/* 2. Featured courses (editorial 1 + 4 grid) */}
        <TrendingCoursesSection maxItems={5} layout="editorial" />

        {/* 3. Popular degree programs (embedded filter + detail explorer -> /courses) */}
        <div id="programs" className="pg-section-anchor">
          <Programs mode="popular" onApplyProgram={handleApplyProgram} />
        </div>

        {/* 4. Why Choose SkillsPath */}
        <AdvantageSection features={ADVANTAGE_FEATURES} variant="editorial" />

        {/* 5. Deep-violet platform highlights & counter strip */}
        <section className="su-stats-sec" id="highlights" aria-labelledby="home-stats-heading">
          <div className="su-wrap">
            <div className="su-sec-head">
              <div className="su-sec-head-copy">
                <div className="su-eyebrow su-eyebrow--dark">{STATS_HEADER.eyebrow}</div>
                <h2 id="home-stats-heading" className="su-h2 su-h2--light">
                  {STATS_HEADER.title}
                </h2>
                <p className="su-lead su-lead--light">{STATS_HEADER.subtitle}</p>
              </div>
            </div>
            <StatsPanel stats={PROGRAM_STATS} />
            <p className="su-stats-disclaimer">{STATS_HEADER.sampleNote}</p>
          </div>
        </section>

        {/* 6. Hybrid learning & weekly rhythm introduction */}
        <JourneySection variant="editorial" />

        {/* 6. Four-step application overview */}
        <AdmissionsSection
          id="admissions"
          navHeight="72px"
          variant="editorial"
          visibleSections={['header', 'steps']}
        />

        {/* 7. Student / alumni testimonials */}
        <div className="ls-pro-band">
          <Section id="alumni" ariaLabelledBy="home-testimonials-heading">
            <SectionHeader
              headingId="home-testimonials-heading"
              eyebrow={ALUMNI_HEADER.eyebrow}
              title={ALUMNI_HEADER.title}
              subtitle={ALUMNI_HEADER.subtitle}
            />
            <div className="ls-alumni-grid">
              {ALUMNI_STORIES.map((story, idx) => (
                <AlumniCard key={story.id} story={story} index={idx} />
              ))}
            </div>
          </Section>
        </div>

        {/* 8. FAQ section + Application CTA */}
        <AdmissionsSection
          id="faq-section"
          navHeight="72px"
          variant="editorial"
          visibleSections={['faq', 'cta']}
        />
      </main>

      {/* 9. Harmonised academic purple footer */}
      <Footer variant="academic" />
    </>
  );
}
