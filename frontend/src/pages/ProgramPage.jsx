import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AchievementTile from '../components/AchievementTile';
import AlumniCard from '../components/AlumniCard';
import AwardCard from '../components/AwardCard';
import CurriculumColumn from '../components/CurriculumColumn';
import FacultyCard from '../components/FacultyCard';
import FeeCalculator from '../components/FeeCalculator';
import FeesTable from '../components/FeesTable';
import Footer from '../components/Footer';
import LogoMarquee from '../components/LogoMarquee';
import Header from '../components/Header';
import Section from '../components/Section';
import SectionHeader from '../components/SectionHeader';
import StatsPanel from '../components/StatsPanel';
import { ACHIEVEMENTS } from '../data/achievements';
import { ALUMNI_HEADER, ALUMNI_STORIES } from '../data/alumni';
import { FEATURED_AWARD, SECONDARY_AWARDS } from '../data/awards';
import { CURRICULUM_COLUMNS, CURRICULUM_HEADER } from '../data/curriculum';
import { FACULTY_HEADER, FACULTY_PROFILES } from '../data/faculty';
import { CALCULATOR_CONFIG, FEES_FOOTNOTE, FEES_HEADER } from '../data/fees';
import { getFeeListNotice } from '../data/fees.config';
import { PARTNER_COMPANIES, PARTNER_ROW_TWO, PARTNERS_HEADER } from '../data/partners';
import { PROGRAMS } from '../data/programs';
import { PROGRAM_STATS, STATS_HEADER } from '../data/stats';
import { usePlatform } from '../context/PlatformContext';
import { coursesService } from '../services/domainServices';

function DownloadIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 3.5v9.5M6.5 9.8L10 13.3l3.5-3.5" />
      <path d="M4 15.8h12" />
    </svg>
  );
}

/**
 * Reusable Pro light marketing sections (Curriculum -> Fees & Financing)
 * used both on standalone ProgramPage (/program) and integrated into the main landing page.
 */
export function ProLightSections({
  firstHeadingAs = 'h2',
  onNavigate,
  onRequestSyllabus,
}) {
  const navigate = useNavigate();
  const { countryCode, currencyCode } = usePlatform();

  const feePrograms = useMemo(
    () =>
      PROGRAMS.slice(0, 8).map((p) => {
        const pricing = coursesService.getCoursePriceForCountry(p, countryCode);
        return {
          id: p.id,
          slug: p.slug,
          name: p.title,
          durationMonths: p.months,
          totalFee: pricing.totalFee,
          monthlyEmi: pricing.monthlyEmi,
        };
      }),
    [countryCode]
  );

  const [selectedProgramId, setSelectedProgramId] = useState(PROGRAMS[0].id);
  const selectedFeeProgram =
    feePrograms.find((item) => item.id === selectedProgramId) || feePrograms[0];
  const [calcFee, setCalcFee] = useState(selectedFeeProgram.totalFee);
  const [calcTenure, setCalcTenure] = useState(
    CALCULATOR_CONFIG.tenures.includes(selectedFeeProgram.durationMonths)
      ? selectedFeeProgram.durationMonths
      : CALCULATOR_CONFIG.defaultTenure
  );
  const [syllabusNotice, setSyllabusNotice] = useState('');

  useEffect(() => {
    setCalcFee(selectedFeeProgram.totalFee);
  }, [countryCode, selectedFeeProgram.totalFee]);

  const handleSelectProgram = (program) => {
    setSelectedProgramId(program.id);
    setCalcFee(program.totalFee);
    if (CALCULATOR_CONFIG.tenures.includes(program.durationMonths)) {
      setCalcTenure(program.durationMonths);
    }
  };

  const handleRequestSyllabusClick = () => {
    if (onRequestSyllabus) {
      onRequestSyllabus();
      return;
    }
    setSyllabusNotice(
      'Opening the Resources & Syllabus Library…'
    );
    const target = '/resources?category=curriculum';
    if (onNavigate) {
      onNavigate(target);
    } else {
      navigate(target);
    }
  };

  const handleAdvisorCta = () => {
    const contactEl = document.getElementById('contact') || document.getElementById('apply');
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const target = `/contact?course=${encodeURIComponent(selectedFeeProgram.slug)}#apply`;
    if (onNavigate) {
      onNavigate(target);
    } else {
      navigate(target);
    }
  };

  return (
    <div className="ls-pro-band">
      {/* 1. CURRICULUM */}
      <Section id="curriculum" ariaLabelledBy="curriculum-heading" className="ls-sec--pro-first">
        <SectionHeader
          as={firstHeadingAs}
          headingId="curriculum-heading"
          eyebrow={CURRICULUM_HEADER.eyebrow}
          title={CURRICULUM_HEADER.title}
          subtitle={CURRICULUM_HEADER.subtitle}
          action={
            <button
              type="button"
              className="ls-btn ls-btn--gradient"
              onClick={handleRequestSyllabusClick}
            >
              <DownloadIcon />
              <span>{CURRICULUM_HEADER.ctaLabel}</span>
            </button>
          }
        />

        <div className="ls-curr-grid">
          {CURRICULUM_COLUMNS.map((column, idx) => (
            <CurriculumColumn key={column.id} column={column} index={idx} />
          ))}
        </div>
        <p className="ls-section-note">
          {syllabusNotice || CURRICULUM_HEADER.sampleNote}
        </p>
      </Section>

      {/* 2. FACULTY */}
      <Section id="faculty" ariaLabelledBy="faculty-heading">
        <SectionHeader
          headingId="faculty-heading"
          eyebrow={FACULTY_HEADER.eyebrow}
          title={FACULTY_HEADER.title}
          subtitle={FACULTY_HEADER.subtitle}
        />

        <div className="ls-faculty-grid">
          {FACULTY_PROFILES.map((member, idx) => (
            <FacultyCard key={member.id} member={member} index={idx} />
          ))}
        </div>
        <p className="ls-section-note">{FACULTY_HEADER.sampleNote}</p>
      </Section>

      {/* 3. HIGHLIGHTS */}
      <Section id="highlights" ariaLabelledBy="highlights-heading">
        <SectionHeader
          headingId="highlights-heading"
          eyebrow={STATS_HEADER.eyebrow}
          title={STATS_HEADER.title}
          subtitle={STATS_HEADER.subtitle}
        />

        <StatsPanel stats={PROGRAM_STATS} />
        <p className="ls-section-note">{STATS_HEADER.sampleNote}</p>
      </Section>

      {/* 4. PARTNERS AND RECOGNITION */}
      <Section id="partners" ariaLabelledBy="partners-heading">
        <SectionHeader
          headingId="partners-heading"
          eyebrow={PARTNERS_HEADER.eyebrow}
          title={PARTNERS_HEADER.title}
          subtitle={PARTNERS_HEADER.subtitle}
        />

        <LogoMarquee
          rowOne={PARTNER_COMPANIES}
          rowTwo={PARTNER_ROW_TWO}
          caption={PARTNERS_HEADER.marqueeLabel}
        />

        <div className="ls-awards-layout">
          <AwardCard award={FEATURED_AWARD} featured />
          <div className="ls-awards-subgrid">
            {SECONDARY_AWARDS.map((award) => (
              <AwardCard key={award.id} award={award} />
            ))}
          </div>
        </div>

        <div className="ls-achievements-grid">
          {ACHIEVEMENTS.map((item, idx) => (
            <AchievementTile key={item.id} item={item} index={idx} />
          ))}
        </div>
      </Section>

      {/* 5. ALUMNI STORIES */}
      <Section id="alumni" ariaLabelledBy="alumni-heading">
        <SectionHeader
          headingId="alumni-heading"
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

      {/* 6. FEES AND FINANCING */}
      <Section id="fees" ariaLabelledBy="fees-heading" className="ls-sec--pro-last">
        <SectionHeader
          headingId="fees-heading"
          eyebrow={FEES_HEADER.eyebrow}
          title={FEES_HEADER.title}
          subtitle={FEES_HEADER.subtitle}
        />

        <div className="ls-fees-layout">
          <div className="ls-fees-left">
            <FeesTable
              programs={feePrograms}
              selectedProgramId={selectedProgramId}
              onSelectProgram={handleSelectProgram}
            />
            <p className="ls-fees-footnote">
              {getFeeListNotice(currencyCode)} {FEES_FOOTNOTE}
            </p>
          </div>

          <FeeCalculator
            fee={calcFee}
            tenure={calcTenure}
            onFeeChange={(next) => {
              setSelectedProgramId(null);
              setCalcFee(next);
            }}
            onTenureChange={setCalcTenure}
            onCtaClick={handleAdvisorCta}
          />
        </div>
      </Section>
    </div>
  );
}

export default function ProgramPage({ onNavigate }) {
  return (
    <div className="ls-page ls-page--pro">
      <Header alwaysSolid />

      <main id="main-content" className="ls-main sp-page-main">
        <ProLightSections firstHeadingAs="h1" onNavigate={onNavigate} />
      </main>

      <Footer variant="navy" onNavigate={onNavigate} />
    </div>
  );
}
