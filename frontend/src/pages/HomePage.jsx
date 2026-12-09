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
import Footer from '../components/Footer';
import { ADVANTAGE_FEATURES } from '../data/advantageFeatures';
import { ALUMNI_HEADER, ALUMNI_STORIES } from '../data/alumni';

export default function HomePage() {
  const navigate = useNavigate();

  const handleApplyProgram = (program) => {
    navigate(
      program?.slug ? `/apply?course=${encodeURIComponent(program.slug)}` : '/apply'
    );
  };

  return (
    <>
      <Header />

      <main id="top">
        {/* 1. Hero section & rotating images + recognition strip */}
        <HeroCarousel />
        <TrustBar />

        {/* 2. Featured courses (5 symmetric carousel cards) */}
        <TrendingCoursesSection maxItems={5} />

        {/* 3. Popular degree programs (compact popular showcase -> /courses) */}
        <div id="programs" className="pg-section-anchor">
          <Programs mode="popular" onApplyProgram={handleApplyProgram} />
        </div>

        {/* 4. Why Choose SkillsPath */}
        <AdvantageSection features={ADVANTAGE_FEATURES} />

        {/* 5. Short hybrid learning & weekly rhythm introduction */}
        <JourneySection />

        {/* 6. Four-step application overview */}
        <AdmissionsSection
          id="admissions"
          navHeight="66px"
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

        {/* 8. Short FAQ section + Application CTA */}
        <AdmissionsSection
          id="faq-section"
          navHeight="66px"
          visibleSections={['faq', 'cta']}
        />
      </main>

      {/* 9. Existing dark blue footer */}
      <Footer variant="navy" />
    </>
  );
}
