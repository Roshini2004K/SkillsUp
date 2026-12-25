import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Cpu,
  CreditCard,
  Eye,
  FileCheck2,
  FlaskConical,
  Globe,
  GraduationCap,
  HeartPulse,
  HelpCircle,
  Landmark,
  Layers,
  Lock,
  Palette,
  Scale,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import HeroNetworkCanvas from '../components/HeroNetworkCanvas';
import WhoWeAreSection from '../components/WhoWeAreSection';
import PathwaysMetroSection from '../components/PathwaysMetroSection';
import JourneyStage from '../components/JourneyStage';
import MissionVisionVenn from '../components/MissionVisionVenn';
import AboutFinalCta from '../components/AboutFinalCta';
import DisciplineIcon from '../components/DisciplineIcon';
import { fetchPublicOfferingsCatalogApi } from '../api/backendApi';
import { usePublishedCourses } from '../services/domainServices';
import { buildCoursesExploreUrl, normalizeCourses } from '../utils/programmeTaxonomy';
import '../styles/aboutPageModern.css';

const WHAT_WE_DO = [
  {
    title: 'Programme Discovery',
    description:
      'Compare 100% online programmes across academic disciplines, qualification levels, durations, and published tuition schedules in one structured catalogue.',
    icon: Compass,
  },
  {
    title: 'Eligibility & Requirements',
    description:
      'Review academic prerequisites, minimum qualification criteria, and required documents clearly before you begin an application.',
    icon: ClipboardCheck,
  },
  {
    title: 'Application Guidance',
    description:
      'Follow a guided online admission workflow with clear milestones, document submission checks, and transparent status updates.',
    icon: FileCheck2,
  },
  {
    title: 'Learning Access After Successful Enrolment',
    description:
      'Once your admission is reviewed, payment is completed, and enrolment is confirmed, gain access to your My Learning workspace.',
    icon: GraduationCap,
  },
];

const STREAM_DISPLAY_META = {
  Engineering: {
    label: 'Technology & Engineering',
    description: 'Computer systems, cloud engineering, industrial automation, and applied technical programmes.',
    icon: Cpu,
    accent: '#4F46E5',
    soft: '#EEF2FF',
    border: 'rgba(79, 70, 229, 0.2)',
    glow: 'rgba(79, 70, 229, 0.16)',
  },
  Science: {
    label: 'AI, Data & Applied Sciences',
    description: 'Artificial intelligence, machine learning, data analytics, and computational sciences.',
    icon: FlaskConical,
    accent: '#7C3AED',
    soft: '#F5F3FF',
    border: 'rgba(124, 58, 237, 0.2)',
    glow: 'rgba(124, 58, 237, 0.16)',
  },
  Management: {
    label: 'Business & Management',
    description: 'Leadership, global operations, marketing strategy, and organisational management.',
    icon: Briefcase,
    accent: '#C2410C',
    soft: '#FFF7ED',
    border: 'rgba(194, 65, 12, 0.2)',
    glow: 'rgba(194, 65, 12, 0.15)',
  },
  Commerce: {
    label: 'Finance & Commerce',
    description: 'Corporate accounting, auditing, financial management, and investment analysis.',
    icon: Landmark,
    accent: '#0F766E',
    soft: '#F0FDFA',
    border: 'rgba(15, 118, 110, 0.2)',
    glow: 'rgba(15, 118, 110, 0.15)',
  },
  Medical: {
    label: 'Healthcare & Life Sciences',
    description: 'Healthcare management, clinical informatics, and public health studies.',
    icon: HeartPulse,
    accent: '#BE123C',
    soft: '#FFF1F2',
    border: 'rgba(190, 18, 60, 0.2)',
    glow: 'rgba(190, 18, 60, 0.15)',
  },
  Design: {
    label: 'Design & Creative Studies',
    description: 'UX/UI product design, digital experiences, and visual brand communication.',
    icon: Palette,
    accent: '#A21CAF',
    soft: '#FDF4FF',
    border: 'rgba(162, 28, 175, 0.2)',
    glow: 'rgba(162, 28, 175, 0.15)',
  },
  Arts: {
    label: 'Arts, Media & Education',
    description: 'Digital media, strategic communication, curriculum design, and educational technology.',
    icon: BookOpen,
    accent: '#0369A1',
    soft: '#F0F9FF',
    border: 'rgba(3, 105, 161, 0.2)',
    glow: 'rgba(3, 105, 161, 0.15)',
  },
  Law: {
    label: 'Law & Regulatory Studies',
    description: 'Corporate governance, technology law, and regulatory compliance.',
    icon: Scale,
    accent: '#B45309',
    soft: '#FEFCE8',
    border: 'rgba(180, 83, 9, 0.22)',
    glow: 'rgba(180, 83, 9, 0.15)',
  },
};

const JOURNEY_STEPS = [
  {
    num: '01',
    title: 'Discover',
    description: 'Browse 100% online programmes by discipline, qualification level, and duration.',
    icon: Search,
  },
  {
    num: '02',
    title: 'Check Eligibility',
    description: 'Review academic prerequisites and required documents for your chosen programme.',
    icon: ClipboardCheck,
  },
  {
    num: '03',
    title: 'Apply',
    description: 'Submit your online admission application with supporting academic details.',
    icon: FileCheck2,
  },
  {
    num: '04',
    title: 'Complete Admission and Payment',
    description: 'Proceed through admission review and complete confirmed tuition payment.',
    icon: CreditCard,
  },
  {
    num: '05',
    title: 'Enrol',
    description: 'Receive official enrolment confirmation once admission and payment are verified.',
    icon: UserCheck,
  },
  {
    num: '06',
    title: 'Access My Learning',
    description: 'Enter My Learning after successful payment and confirmed enrolment.',
    icon: GraduationCap,
  },
];

const COMMITMENTS = [
  {
    title: 'Clear Programme Information',
    description:
      'Every published programme lists its qualification level, duration, study format, and curriculum overview so you can evaluate options without guesswork.',
    icon: BookOpen,
    wide: true,
  },
  {
    title: 'Transparent Fee Information',
    description:
      'Published programme fees are presented clearly by currency and region, with no hidden charges or unsupported financing claims.',
    icon: ShieldCheck,
    wide: true,
  },
  {
    title: 'Guided Application Process',
    description:
      'Structured steps help you check eligibility, prepare documents, and track your admission status from submission to confirmation.',
    icon: CheckCircle2,
    wide: false,
  },
  {
    title: 'Learner Support',
    description:
      'Dedicated enquiry channels connect prospective and enrolled learners with timely guidance on programmes and admissions.',
    icon: HelpCircle,
    wide: false,
  },
  {
    title: 'Privacy and Information Transparency',
    description:
      'Your personal and academic records are handled with clear privacy standards and used strictly for admission and learning delivery.',
    icon: Lock,
    wide: false,
  },
];

export default function AboutPage() {
  const { courses } = usePublishedCourses();
  const [verifiedUniversities, setVerifiedUniversities] = useState([]);
  const [partnersLoaded, setPartnersLoaded] = useState(false);

  const normalizedCourses = useMemo(() => normalizeCourses(courses), [courses]);

  // Dynamically derive Academic Diversity cards from published catalogue data
  const academicFields = useMemo(() => {
    const streamCounts = new Map();
    for (const c of normalizedCourses) {
      const stream = c.academicStream || c.field;
      if (!stream) continue;
      streamCounts.set(stream, (streamCounts.get(stream) || 0) + 1);
    }

    const orderedKeys = [
      ...Object.keys(STREAM_DISPLAY_META).filter((k) => streamCounts.has(k)),
      ...[...streamCounts.keys()].filter((k) => !STREAM_DISPLAY_META[k]).sort(),
    ];

    return orderedKeys.map((stream) => {
      const meta = STREAM_DISPLAY_META[stream] || {
        label: stream,
        description: `Explore 100% online programmes in ${stream}.`,
        icon: Layers,
        accent: '#5425B8',
        soft: '#F3EEFF',
        border: 'rgba(84, 37, 184, 0.18)',
        glow: 'rgba(84, 37, 184, 0.15)',
      };
      return {
        stream,
        label: meta.label,
        description: meta.description,
        count: streamCounts.get(stream) || 0,
        icon: meta.icon,
        accent: meta.accent,
        soft: meta.soft,
        border: meta.border,
        glow: meta.glow,
        to: buildCoursesExploreUrl({ academicStream: stream }),
      };
    });
  }, [normalizedCourses]);

  // Dynamically derive Qualification Pathways from published catalogue data (no empty/unavailable cards)
  const qualificationPathways = useMemo(() => {
    const defs = [
      {
        key: 'bachelors',
        label: "Bachelor's Degrees",
        description: 'Undergraduate degree programmes building foundational academic and career expertise online.',
        filter: (c) => c.programmeLevel === 'UG',
        to: buildCoursesExploreUrl({ programmeLevel: 'UG' }),
      },
      {
        key: 'masters',
        label: "Master's Degrees",
        description: 'Postgraduate master’s programmes for advanced specialisation across science, law, and education.',
        filter: (c) =>
          c.programmeLevel === 'PG' && c.programme !== 'MBA' && c.programme !== 'PG Diploma',
        to: buildCoursesExploreUrl({ programmeLevel: 'PG' }),
      },
      {
        key: 'mba',
        label: 'MBA',
        description: 'Postgraduate business administration tracks focused on leadership, finance, and strategy.',
        filter: (c) => c.programme === 'MBA',
        to: buildCoursesExploreUrl({ programme: 'MBA' }),
      },
      {
        key: 'pg-diploma',
        label: 'PG Diploma',
        description: 'Focused postgraduate diplomas designed for applied industry capability.',
        filter: (c) => c.programme === 'PG Diploma',
        to: buildCoursesExploreUrl({ programme: 'PG Diploma' }),
      },
      {
        key: 'diploma',
        label: 'Diploma',
        description: 'Structured diploma pathways in design, compliance, and applied disciplines.',
        filter: (c) => c.programmeLevel === 'Diploma' || c.programme === 'Diploma',
        to: buildCoursesExploreUrl({ programmeLevel: 'Diploma' }),
      },
      {
        key: 'certificate',
        label: 'Professional Certificate',
        description: 'Targeted certificate programmes for practical upskilling in high-demand areas.',
        filter: (c) => c.programme === 'Certificate',
        to: buildCoursesExploreUrl({ programme: 'Certificate' }),
      },
      {
        key: 'short-course',
        label: 'Short Course',
        description: 'Concise online courses for focused skill development on a flexible schedule.',
        filter: (c) => c.programme === 'Short Course',
        to: buildCoursesExploreUrl({ programme: 'Short Course' }),
      },
    ];

    return defs
      .map((def) => ({
        ...def,
        count: normalizedCourses.filter(def.filter).length,
      }))
      .filter((item) => item.count > 0);
  }, [normalizedCourses]);

  // Fetch verified participating institutions from backend offerings API
  useEffect(() => {
    let cancelled = false;
    fetchPublicOfferingsCatalogApi()
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res?.universities) ? res.universities : [];
        setVerifiedUniversities(list.filter((u) => Number(u.activeOfferingCount) > 0));
        setPartnersLoaded(true);
      })
      .catch(() => {
        if (!cancelled) {
          setVerifiedUniversities([]);
          setPartnersLoaded(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Scroll reveal observer
  useEffect(() => {
    const els = Array.from(document.querySelectorAll('.sp-ab-reveal'));
    if (els.length === 0) return undefined;

    if (
      typeof window === 'undefined' ||
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      els.forEach((el) => el.classList.add('is-visible'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '80px 0px 80px 0px' }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [academicFields.length, qualificationPathways.length, verifiedUniversities.length]);

  return (
    <div className="sp-shell sp-ab-root">
      <Header alwaysSolid />

      <main id="main-content" className="sp-ab-main">
        {/* 1. PREMIUM ABOUT HERO */}
        <section className="sp-ab-hero" aria-labelledby="about-hero-heading">
          <HeroNetworkCanvas className="sp-ab-hero-canvas" />
          <div className="sp-ab-hero-glow" aria-hidden="true" />

          <div className="sp-ab-container">
            <div className="sp-ab-hero-grid">
              <div className="sp-ab-hero-copy">
                <span className="sp-ab-eyebrow sp-ab-eyebrow--glass sp-ab-hero-enter">
                  <span className="sp-ab-eyebrow-dot" aria-hidden="true" />
                  100% Online Higher Education
                </span>

                <h1 id="about-hero-heading" className="sp-ab-h1 sp-ab-hero-enter sp-ab-hero-enter--d1">
                  Education That Opens New Possibilities.
                </h1>

                <p className="sp-ab-lead sp-ab-lead--light sp-ab-hero-enter sp-ab-hero-enter--d2">
                  SkillsPath is a 100% online higher-education programme discovery platform
                  connecting learners with paid university programmes across disciplines and
                  qualification levels—from initial exploration to confirmed enrolment.
                </p>

                <div className="sp-ab-btn-row sp-ab-hero-enter sp-ab-hero-enter--d3">
                  <Link to="/courses" className="sp-ab-btn sp-ab-btn--primary">
                    <span>Explore Programmes</span>
                    <ArrowRight size={17} className="sp-ab-btn-ic" aria-hidden="true" />
                  </Link>
                  <a href="#who-we-are" className="sp-ab-btn sp-ab-btn--glass">
                    <span>Discover Our Approach</span>
                  </a>
                </div>
              </div>

              <div className="sp-ab-hero-visual sp-ab-hero-enter sp-ab-hero-enter--d2">
                <div className="sp-ab-hero-frame">
                  <img
                    src="/images/about-hero-bg.jpg"
                    alt="Online higher-education learner studying with digital resources"
                  />
                  <div className="sp-ab-hero-glass-note">
                    <span className="sp-ab-hero-glass-icon" aria-hidden="true">
                      <Globe size={18} />
                    </span>
                    <div>
                      <p className="sp-ab-hero-glass-title">100% Online Learning Experience</p>
                      <p className="sp-ab-hero-glass-sub">
                        Structured discovery, clear eligibility, and guided admissions.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. WHO WE ARE */}
        <WhoWeAreSection
          programmeCount={normalizedCourses.length || 30}
          disciplineCount={academicFields.length || 8}
        />

        {/* 3. WHAT WE DO */}
        <section id="what-we-do" className="sp-ab-sec sp-ab-sec--white" aria-labelledby="what-we-do-heading">
          <div className="sp-ab-container">
            <div className="sp-ab-sec-head sp-ab-sec-head--center sp-ab-reveal">
              <span className="sp-ab-eyebrow">What We Do</span>
              <h2 id="what-we-do-heading" className="sp-ab-h2">
                Built Around Every Stage of Your{' '}
                <span className="sp-ab-heading-accent">Enrolment</span>
              </h2>
              <p className="sp-ab-lead">
                From exploring disciplines to unlocking your online learning space, each stage is
                designed for clarity and confidence.
              </p>
            </div>

            <div className="sp-ab-grid-4">
              {WHAT_WE_DO.map((item) => {
                const Icon = item.icon;
                return (
                  <article key={item.title} className="sp-ab-card sp-ab-card--lift sp-ab-reveal">
                    <span className="sp-ab-icon-box" aria-hidden="true">
                      <Icon size={22} />
                    </span>
                    <h3 className="sp-ab-h3">{item.title}</h3>
                    <p className="sp-ab-body">{item.description}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. ACADEMIC DIVERSITY */}
        <section
          id="academic-diversity"
          className="sp-ab-sec sp-ab-sec--cream"
          aria-labelledby="academic-diversity-heading"
        >
          <div className="sp-ab-container">
            <div className="sp-ab-sec-head-row sp-ab-reveal">
              <div style={{ maxWidth: '680px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <span className="sp-ab-eyebrow">Academic Diversity</span>
                <h2 id="academic-diversity-heading" className="sp-ab-h2">
                  Explore <span className="sp-ab-heading-accent">Disciplines</span> Across the
                  Catalogue
                </h2>
                <p className="sp-ab-lead">
                  Browse 100% online programmes across our published academic streams. Select any
                  field to view matching programmes in the catalogue.
                </p>
              </div>
              <Link to="/courses" className="sp-ab-btn sp-ab-btn--outline">
                <span>View All Programmes</span>
                <ArrowRight size={16} className="sp-ab-btn-ic" aria-hidden="true" />
              </Link>
            </div>

            <div className="sp-ab-field-grid">
              {academicFields.map((field) => (
                <Link
                  key={field.stream}
                  to={field.to}
                  className="sp-ab-field-card sp-ab-reveal"
                  style={{
                    '--disc-accent': field.accent,
                    '--disc-soft': field.soft,
                    '--disc-border': field.border,
                    '--disc-glow': field.glow,
                  }}
                >
                  <span className="sp-ab-field-accent-bar" aria-hidden="true" />
                  <div className="sp-ab-field-body">
                    <div className="sp-ab-field-top">
                      <span className="sp-ab-disc-icon" aria-hidden="true">
                        <DisciplineIcon stream={field.stream} size={26} />
                      </span>
                      <span className="sp-ab-count-pill">
                        <span className="sp-ab-count-dot" aria-hidden="true" />
                        <span>
                          {field.count} {field.count === 1 ? 'Programme' : 'Programmes'}
                        </span>
                      </span>
                    </div>
                    <h3 className="sp-ab-field-title">{field.label}</h3>
                    <p className="sp-ab-field-desc">{field.description}</p>
                  </div>
                  <div className="sp-ab-field-footer">
                    <span className="sp-ab-field-link">
                      <span>Explore {field.stream}</span>
                      <span className="sp-ab-field-arrow" aria-hidden="true">
                        <ArrowRight size={14} />
                      </span>
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 5. QUALIFICATION PATHWAYS */}
        <PathwaysMetroSection qualificationPathways={qualificationPathways} />

        {/* 6. LEARNER JOURNEY */}
        <JourneyStage steps={JOURNEY_STEPS} />

        {/* 7. MISSION & VISION */}
        <section
          id="mission-vision"
          className="sp-ab-sec sp-ab-sec--white"
          aria-labelledby="mission-vision-heading"
        >
          <div className="sp-ab-container">
            <div className="sp-ab-sec-head sp-ab-sec-head--center sp-ab-reveal">
              <span className="sp-ab-eyebrow">Mission &amp; Vision</span>
              <h2 id="mission-vision-heading" className="sp-ab-h2">
                Purpose-Driven{' '}
                <span className="sp-ab-heading-accent">Online Higher Education</span>
              </h2>
            </div>

            <MissionVisionVenn />
          </div>
        </section>

        {/* 8. OUR ACADEMIC PARTNERS */}
        <section
          id="academic-partners"
          className="sp-ab-sec sp-ab-sec--cream"
          aria-labelledby="academic-partners-heading"
        >
          <div className="sp-ab-container">
            <div className="sp-ab-sec-head-row sp-ab-reveal">
              <div style={{ maxWidth: '680px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <span className="sp-ab-eyebrow">Our Academic Partners</span>
                <h2 id="academic-partners-heading" className="sp-ab-h2">
                  Verified <span className="sp-ab-heading-accent">Participating Institutions</span>
                </h2>
                <p className="sp-ab-lead">
                  Institutions listed here reflect active, verified programme offerings published on
                  the SkillsPath platform.
                </p>
              </div>
              <Link to="/universities" className="sp-ab-btn sp-ab-btn--outline">
                <span>View Institutions Directory</span>
                <ArrowRight size={16} className="sp-ab-btn-ic" aria-hidden="true" />
              </Link>
            </div>

            {verifiedUniversities.length > 0 ? (
              <div className="sp-ab-partner-grid">
                {verifiedUniversities.map((uni) => (
                  <Link
                    key={uni.id || uni.slug || uni.name}
                    to={buildCoursesExploreUrl({ university: uni.name })}
                    className="sp-ab-partner-card sp-ab-reveal"
                  >
                    <span className="sp-ab-partner-monogram" aria-hidden="true">
                      {uni.name?.trim().charAt(0).toUpperCase() || 'U'}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <h3 className="sp-ab-h3" style={{ fontSize: '17px' }}>
                        {uni.name}
                      </h3>
                      <p className="sp-ab-body" style={{ fontSize: '13.5px', marginTop: '4px' }}>
                        {uni.country ? `${uni.country} · ` : ''}
                        {uni.activeOfferingCount}{' '}
                        {uni.activeOfferingCount === 1 ? 'Active Offering' : 'Active Offerings'}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="sp-ab-neutral-box sp-ab-reveal">
                <div style={{ maxWidth: '660px' }}>
                  <h3 className="sp-ab-h3">
                    {partnersLoaded
                      ? 'Participating Institutions Published as Offerings Open'
                      : 'Loading Participating Institutions…'}
                  </h3>
                  <p className="sp-ab-body" style={{ marginTop: '6px' }}>
                    SkillsPath only displays verified participating institutions with active online
                    programme offerings. Explore our published programme catalogue to review current
                    course details.
                  </p>
                </div>
                <Link to="/courses" className="sp-ab-btn sp-ab-btn--primary">
                  <span>Browse Catalogue</span>
                  <ArrowRight size={16} className="sp-ab-btn-ic" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* 9. OUR COMMITMENT TO LEARNERS */}
        <section
          id="our-commitment"
          className="sp-ab-sec sp-ab-sec--white"
          aria-labelledby="our-commitment-heading"
        >
          <div className="sp-ab-container">
            <div className="sp-ab-sec-head sp-ab-sec-head--center sp-ab-reveal">
              <span className="sp-ab-eyebrow">Our Commitment to Learners</span>
              <h2 id="our-commitment-heading" className="sp-ab-h2">
                Standards You Can <span className="sp-ab-heading-accent">Rely On</span>
              </h2>
              <p className="sp-ab-lead">
                We commit to clear, accurate information across programmes, tuition, admissions, and
                learner data privacy.
              </p>
            </div>

            <div className="sp-ab-commit-grid">
              {COMMITMENTS.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.title}
                    className={`sp-ab-card sp-ab-card--lift sp-ab-reveal ${
                      item.wide ? 'sp-ab-commit-card--wide' : 'sp-ab-commit-card--third'
                    }`}
                  >
                    <span className="sp-ab-icon-box" aria-hidden="true">
                      <Icon size={21} />
                    </span>
                    <h3 className="sp-ab-h3">{item.title}</h3>
                    <p className="sp-ab-body">{item.description}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 10. FINAL CTA */}
        <AboutFinalCta />
      </main>

      <Footer variant="navy" />
    </div>
  );
}
