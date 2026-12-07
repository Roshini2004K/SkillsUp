import { useCallback, useEffect, useRef, useState } from 'react';
import Header from './components/Header';
import HeroCarousel from './components/HeroCarousel';
import TrustBar from './components/TrustBar';
import TrendingCoursesSection from './components/TrendingCoursesSection';
import AdvantageSection from './components/AdvantageSection';
import JourneySection from './components/JourneySection';
import JourneySteps from './components/JourneySteps';
import AdmissionsSection from './components/AdmissionsSection';
import AuroraClosingSections from './components/AuroraClosingSections';
import Programs from './pages/Programs';
import DegreePage from './pages/DegreePage';
import ProgramPage, { ProLightSections } from './pages/ProgramPage';
import NotFoundPage from './pages/NotFoundPage';
import { ADVANTAGE_FEATURES } from './data/advantageFeatures';

function scrollToSection(id) {
  const target = document.getElementById(id);
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function resolvePageRoute() {
  if (typeof window === 'undefined') return '/';
  const params = new URLSearchParams(window.location.search);
  const pageParam = (params.get('page') || params.get('preview') || '').toLowerCase();
  if (pageParam === 'degree') return '/degree';
  if (pageParam === 'program') return '/program';

  const path = (window.location.pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';
  if (path === '/' || path === '/programs') return '/';
  if (path === '/degree' || path === '/degree-validity') return '/degree';
  if (path === '/program' || path === '/program-overview') return '/program';
  return '/404';
}

export default function App() {
  const previewSection =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('preview')
      : null;

  const [route, setRoute] = useState(resolvePageRoute);
  const [routeNonce, setRouteNonce] = useState(0);
  const [level, setLevel] = useState('All');
  const [openDropdown, setOpenDropdown] = useState(null);
  const [programsButtonLabel, setProgramsButtonLabel] = useState('Explore Programs');
  const [selectedProgramId, setSelectedProgramId] = useState(null);
  const [selectionNonce, setSelectionNonce] = useState(0);
  const [applyProgramTitle, setApplyProgramTitle] = useState('');
  const [activeSection, setActiveSection] = useState('');
  const [programsActive, setProgramsActive] = useState(() => {
    const hash = (window.location.hash || '').toLowerCase();
    const path = (window.location.pathname || '').toLowerCase().replace(/\/+$/, '');
    return hash === '#programs' || path === '/programs';
  });

  const programsSectionRef = useRef(null);
  const hasMountedRef = useRef(false);

  // Sync client-side route with browser Back/Forward buttons
  useEffect(() => {
    const onPopState = () => {
      setRoute(resolvePageRoute());
      setRouteNonce((n) => n + 1);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleNavigate = useCallback((href) => {
    if (!href) return;
    const url = new URL(href, window.location.origin);
    const nextPath = url.pathname.toLowerCase().replace(/\/+$/, '') || '/';
    const nextHash = url.hash;
    const nextSearch = url.search;

    window.history.pushState({}, '', `${nextPath}${nextSearch}${nextHash}`);
    setRoute(resolvePageRoute());
    setRouteNonce((n) => n + 1);
  }, []);

  // Scroll cleanly after route commits:
  // - On browser reload: clear leftover #hash and start at top (0, 0).
  // - On route change / Back / Forward: scroll to #hash if present, else top (0, 0).
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    const isInitialMount = !hasMountedRef.current;
    hasMountedRef.current = true;

    const navEntry = performance.getEntriesByType?.('navigation')?.[0];
    const isReload = isInitialMount && navEntry?.type === 'reload';

    if (isReload) {
      if (window.location.hash) {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
      }
      const raf = window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      });
      return () => window.cancelAnimationFrame(raf);
    }

    const hash = (window.location.hash || '').toLowerCase();
    const path = (window.location.pathname || '').toLowerCase().replace(/\/+$/, '');
    const targetId =
      path === '/programs'
        ? 'programs'
        : hash.startsWith('#') && hash.length > 1
          ? hash.slice(1)
          : '';

    const raf = window.requestAnimationFrame(() => {
      if (targetId) {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: isInitialMount ? 'auto' : 'smooth', block: 'start' });
          return;
        }
      }
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    });

    return () => window.cancelAnimationFrame(raf);
  }, [route, routeNonce]);

  // Track active homepage section for navbar highlighting
  useEffect(() => {
    if (route !== '/' || typeof IntersectionObserver === 'undefined') return undefined;

    const trackedIds = ['programs', 'learning', 'alumni', 'fees', 'admissions', 'about', 'apply'];
    const elements = trackedIds.map((id) => document.getElementById(id)).filter(Boolean);
    if (!elements.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          const nextId = visible[0].target.id;
          setActiveSection(nextId);
          setProgramsActive(nextId === 'programs');
        }
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: [0.05, 0.2, 0.4] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [route]);

  useEffect(() => {
    if (route === '/degree') {
      document.title = 'Degree Validity · SkillsPath University';
    } else if (route === '/program') {
      document.title = 'Program Overview · SkillsPath University';
    } else if (route === '/404') {
      document.title = 'Page Not Found · SkillsPath University';
    } else {
      document.title = programsActive
        ? 'Programs · SkillsPath University'
        : 'SkillsPath University – Online MBA & Diplomas';
    }
  }, [route, programsActive]);

  const handleSelectProgram = useCallback((program) => {
    setLevel('All');
    setSelectedProgramId(program.id);
    setSelectionNonce((n) => n + 1);
    setProgramsButtonLabel(program.title);
    window.requestAnimationFrame(() => scrollToSection('programs'));
  }, []);

  const handleSelectLevel = useCallback((nextLevel) => {
    setLevel(nextLevel);
    setSelectedProgramId(null);
    setSelectionNonce((n) => n + 1);
    setProgramsButtonLabel(
      nextLevel === 'MBA'
        ? 'MBA programs'
        : nextLevel === 'Diploma'
          ? 'PG Diplomas'
          : 'Explore Programs'
    );
    window.requestAnimationFrame(() => scrollToSection('programs'));
  }, []);

  const handleApplyProgram = useCallback((program) => {
    if (program?.title) {
      setApplyProgramTitle(program.title);
    }
    scrollToSection('apply');
  }, []);

  if (previewSection === 'journey-steps') {
    return (
      <main id="top">
        <JourneySteps />
      </main>
    );
  }

  if (previewSection === 'admissions') {
    return (
      <main id="top">
        <AdmissionsSection headingTag="h1" />
      </main>
    );
  }

  if (previewSection === 'aurora') {
    return (
      <main id="top">
        <AuroraClosingSections selectedProgramTitle={applyProgramTitle} onNavigate={handleNavigate} />
      </main>
    );
  }

  // Standalone Page 1: Aurora light (/degree)
  if (route === '/degree') {
    return <DegreePage onNavigate={handleNavigate} selectedProgramTitle={applyProgramTitle} />;
  }

  // Standalone Page 2: Pro light (/program)
  if (route === '/program') {
    return <ProgramPage onNavigate={handleNavigate} />;
  }

  // Unknown URL -> 404 page
  if (route === '/404') {
    const missingPath = typeof window !== 'undefined' ? window.location.pathname : '';
    return <NotFoundPage onNavigate={handleNavigate} missingPath={missingPath} />;
  }

  // Main landing page (/)
  return (
    <>
      <Header
        isProgramsPage={programsActive}
        activeSection={activeSection}
        openDropdown={openDropdown}
        onOpenDropdownChange={setOpenDropdown}
        programsButtonLabel={programsButtonLabel}
        onSelectProgram={handleSelectProgram}
        onSelectLevel={handleSelectLevel}
      />

      <main id="top">
        <HeroCarousel />
        <TrustBar />
        <TrendingCoursesSection />
        <div ref={programsSectionRef} id="programs" className="pg-section-anchor">
          <Programs
            initialLevel={level}
            initialSelectedId={selectedProgramId}
            selectionNonce={selectionNonce}
            onApplyProgram={handleApplyProgram}
          />
        </div>
        <AdvantageSection features={ADVANTAGE_FEATURES} />
        <JourneySection />
        <ProLightSections
          firstHeadingAs="h2"
          onNavigate={handleNavigate}
          onRequestSyllabus={() => scrollToSection('apply')}
        />
        <JourneySteps />
        <AdmissionsSection navHeight="66px" />
        <AuroraClosingSections selectedProgramTitle={applyProgramTitle} onNavigate={handleNavigate} />
      </main>
    </>
  );
}
