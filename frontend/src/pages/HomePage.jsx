import Header from '../components/Header';
import HeroSection from '../components/HeroSection/HeroSection';
import WhyChooseSkillsPath from '../components/home/WhyChooseSkillsPath';
import LearningCategories from '../components/home/LearningCategories';
import InDemandCourses from '../components/home/InDemandCourses';
import ProgramFinder from '../components/home/ProgramFinder';
import LearningPathways from '../components/home/LearningPathways';
import AmbitionsShowcase from '../components/home/AmbitionsShowcase';
import OnlineHybridSection from '../components/home/OnlineHybridSection';
import LearningExperience from '../components/home/LearningExperience';
import JourneySection from '../components/JourneySection';
import AdmissionsSection from '../components/AdmissionsSection';
import AlumniCard from '../components/AlumniCard';
import StatsPanel from '../components/StatsPanel';
import Footer from '../components/Footer';
import { ALUMNI_HEADER, ALUMNI_STORIES } from '../data/alumni';
import { PROGRAM_STATS, STATS_HEADER } from '../data/stats';
import '../styles/stitchHome.css';

export default function HomePage() {
  return (
    <>
      <Header variant="home" />

      <main id="top" className="su-home">
        {/* 1. Hero section & rotating images + University partners marquee */}
        <HeroSection />

        {/* 3. Why Choose SkillsPath */}
        <WhyChooseSkillsPath />

        {/* 4. Learning categories */}
        <LearningCategories />

        {/* 5. In-demand courses carousel */}
        <InDemandCourses />

        {/* 6. Programme finder with live filters */}
        <ProgramFinder />

        {/* 6b. Explore Your Learning Pathways */}
        <LearningPathways />

        {/* 7. Learning around your ambitions */}
        <AmbitionsShowcase />

        {/* 8. Online & hybrid learning */}
        <OnlineHybridSection />

        {/* 9. The SkillsPath learning experience */}
        <LearningExperience />

        {/* 10. Deep-navy platform highlights & counter band */}
        <section className="sh-stats" id="highlights" aria-labelledby="home-stats-heading">
          <div className="sh-stats__ambient" aria-hidden="true">
            <div className="sh-stats__grid-bg" />
            <div className="sh-stats__glow" />
            <div className="sh-stats__ring sh-stats__ring--tr" />
            <div className="sh-stats__ring sh-stats__ring--bl" />
          </div>

          <div className="sh-container sh-stats__inner">
            <div className="sh-stats__head">
              <div className="sh-stats__eyebrow-pill">
                <svg
                  className="sh-stats__eyebrow-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                  <circle cx="7" cy="7" r="1.2" fill="currentColor" stroke="none" />
                </svg>
                <span>{STATS_HEADER.eyebrow}</span>
              </div>

              <h2 id="home-stats-heading" className="sh-stats__title">
                Our <span className="sh-stats__title-gradient">Learning Community</span>
              </h2>
              <p className="sh-stats__subtitle">{STATS_HEADER.subtitle}</p>
            </div>
            <StatsPanel stats={PROGRAM_STATS} variant="stitch" />
            <p className="sh-stats__disclaimer">{STATS_HEADER.sampleNote}</p>
          </div>
        </section>

        {/* 11. Learning journey & weekly cadence */}
        <JourneySection variant="stitch" />

        {/* 12. Four-step application stacking folder cards */}
        <AdmissionsSection
          id="admissions"
          navHeight="80px"
          variant="stitch"
          visibleSections={['header', 'steps']}
        />

        {/* 13. Graduate success stories */}
        <section id="alumni" className="sh-alumni" aria-labelledby="home-testimonials-heading">
          <div className="sh-container">
            <div className="sh-sec-head">
              <div className="sh-sec-head__copy">
                <h2 id="home-testimonials-heading" className="sh-sec-title">
                  Learning Experiences and <span className="sh-title-accent">Achievements</span>
                </h2>
                <p className="sh-sec-lead">{ALUMNI_HEADER.subtitle}</p>
              </div>
            </div>
          </div>

          <div className="sh-alumni-marquee">
            <div className="sh-alumni-track">
              {ALUMNI_STORIES.map((story, idx) => (
                <AlumniCard key={story.id} story={story} index={idx} variant="stitch" />
              ))}
              {ALUMNI_STORIES.map((story, idx) => (
                <div key={`${story.id}-dup`} className="sh-alumni-dup" aria-hidden="true">
                  <AlumniCard story={story} index={idx} variant="stitch" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 14. FAQ section + Application CTA */}
        <AdmissionsSection
          id="faq-section"
          navHeight="80px"
          variant="stitch"
          visibleSections={['faq', 'cta']}
        />
      </main>

      {/* 15. Stitch academic footer */}
      <Footer variant="stitch" />
    </>
  );
}
