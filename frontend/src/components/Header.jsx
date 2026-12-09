import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { FEATURED_PROGRAM, PROGRAMS, TAG_RANK } from '../data/programs';
import { EXPLORE_NAV_ITEMS } from '../data/navigation';
import { usePlatform } from '../context/PlatformContext';
import { formatCurrencyAmount } from '../services/countryCurrencyService';
import { coursesService } from '../services/domainServices';
import skillsPathLogo from '../assets/brand/skillspath-logo.png';
import SearchOverlay from './SearchOverlay';
import RippleLink from './RippleLink';

function LevelIcon({ level }) {
  if (level === 'MBA') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2 9l10-5 10 5-10 5z" />
        <path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </svg>
  );
}

function ExploreIcon({ name }) {
  switch (name) {
    case 'book':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 4h12a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z" />
          <path d="M4 17a3 3 0 0 1 3-3h12" />
        </svg>
      );
    case 'briefcase':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="7" width="18" height="13" rx="2" />
          <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      );
    case 'chart':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
        </svg>
      );
    case 'help':
    default:
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01" />
        </svg>
      );
  }
}

function getFocusableMenuItems(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll('a[href], button:not([disabled])'));
}

export default function Header({ alwaysSolid = false }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, countryCode } = usePlatform();

  const portalTarget = user ? '/student' : '/login';
  const portalLabel = user ? 'Learner Portal' : 'Login';
  const applyTarget = user ? '/student/apply' : '/apply';

  const [solid, setSolid] = useState(alwaysSolid);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileProgramsOpen, setMobileProgramsOpen] = useState(false);
  const [mobileExploreOpen, setMobileExploreOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const headerRef = useRef(null);
  const midRef = useRef(null);
  const searchBtnRef = useRef(null);
  const burgerBtnRef = useRef(null);
  const mobileCloseBtnRef = useRef(null);
  const programsWrapRef = useRef(null);
  const programsBtnRef = useRef(null);
  const programsMenuRef = useRef(null);
  const exploreWrapRef = useRef(null);
  const exploreBtnRef = useRef(null);
  const exploreMenuRef = useRef(null);

  const isCoursesRoute = location.pathname.startsWith('/courses');
  const isExploreRoute = EXPLORE_NAV_ITEMS.some((item) => location.pathname === item.href);

  const mbaColumn = useMemo(
    () =>
      PROGRAMS.filter((p) => p.level === 'MBA')
        .sort((a, b) => TAG_RANK[a.tag] - TAG_RANK[b.tag])
        .slice(0, 4),
    []
  );

  const diplomaColumn = useMemo(
    () =>
      PROGRAMS.filter((p) => p.level === 'Diploma')
        .sort((a, b) => TAG_RANK[a.tag] - TAG_RANK[b.tag])
        .slice(0, 4),
    []
  );

  const featuredPricing = coursesService.getCoursePriceForCountry(FEATURED_PROGRAM, countryCode);

  useEffect(() => {
    setOpenDropdown(null);
    setMenuOpen(false);
    setMobileProgramsOpen(false);
    setMobileExploreOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (alwaysSolid || location.pathname !== '/') {
      setSolid(true);
      return undefined;
    }
    const onScroll = () => setSolid(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [alwaysSolid, location.pathname]);

  // Lock body scroll while mobile menu is open
  useEffect(() => {
    if (!menuOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const raf = window.requestAnimationFrame(() => {
      mobileCloseBtnRef.current?.focus();
    });
    return () => {
      window.cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
    };
  }, [menuOpen]);

  const closeMobileMenu = useCallback((returnFocus = false) => {
    setMenuOpen(false);
    setMobileProgramsOpen(false);
    setMobileExploreOpen(false);
    if (returnFocus) {
      window.requestAnimationFrame(() => burgerBtnRef.current?.focus());
    }
  }, []);

  const openSearch = useCallback(() => {
    setSearchOpen(true);
    setMenuOpen(false);
    setOpenDropdown(null);
  }, []);

  const closeSearch = useCallback((skipFocus) => {
    setSearchOpen(false);
    setSearchQuery('');
    if (!skipFocus) {
      searchBtnRef.current?.focus();
    }
  }, []);

  const toggleSearch = () => {
    if (searchOpen) {
      closeSearch(false);
    } else {
      openSearch();
    }
  };

  const handleToggleDropdown = useCallback((key) => {
    setSearchOpen(false);
    setSearchQuery('');
    setOpenDropdown((prev) => (prev === key ? null : key));
  }, []);

  // Global keyboard shortcuts for search, Esc for dropdowns & mobile menu
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (searchOpen) {
          closeSearch(false);
          return;
        }
        if (menuOpen) {
          closeMobileMenu(true);
          return;
        }
        if (openDropdown === 'programs') {
          setOpenDropdown(null);
          programsBtnRef.current?.focus();
          return;
        }
        if (openDropdown === 'explore') {
          setOpenDropdown(null);
          exploreBtnRef.current?.focus();
          return;
        }
      }
      const activeTag = document.activeElement?.tagName || '';
      const typing = /INPUT|TEXTAREA|SELECT/.test(activeTag);
      if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        openSearch();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, menuOpen, openDropdown, openSearch, closeSearch, closeMobileMenu]);

  // Click outside closes Our Programs / Explore popups and mobile menu
  useEffect(() => {
    if (!openDropdown && !menuOpen) return undefined;
    const onMouseDown = (e) => {
      if (openDropdown === 'programs' && programsWrapRef.current && !programsWrapRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
      if (openDropdown === 'explore' && exploreWrapRef.current && !exploreWrapRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
      if (menuOpen && headerRef.current && !headerRef.current.contains(e.target)) {
        closeMobileMenu(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [openDropdown, menuOpen, closeMobileMenu]);

  // Keyboard navigation inside Explore dropdown
  const handleTriggerKeyDown = (key, menuRef) => (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (openDropdown !== key) {
        setOpenDropdown(key);
      }
      window.requestAnimationFrame(() => {
        const items = getFocusableMenuItems(menuRef.current);
        items[0]?.focus();
      });
    } else if (e.key === 'ArrowUp' && openDropdown === key) {
      e.preventDefault();
      const items = getFocusableMenuItems(menuRef.current);
      items[items.length - 1]?.focus();
    }
  };

  const handleMenuKeyDown = (menuRef, triggerRef) => (e) => {
    const items = getFocusableMenuItems(menuRef.current);
    if (!items.length) return;
    const idx = items.indexOf(document.activeElement);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(idx + 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(idx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      items[items.length - 1]?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpenDropdown(null);
      triggerRef.current?.focus();
    }
  };

  const handleDropdownBlur = (wrapRef, key) => (e) => {
    if (openDropdown === key && wrapRef.current && !wrapRef.current.contains(e.relatedTarget)) {
      setOpenDropdown(null);
    }
  };

  const handleRouteNavigate = useCallback(
    (href) => (e) => {
      if (e) e.preventDefault();
      setOpenDropdown(null);
      closeMobileMenu(false);
      navigate(href);
    },
    [closeMobileMenu, navigate]
  );

  const isProgramsOpen = openDropdown === 'programs';
  const isExploreOpen = openDropdown === 'explore';
  const headerClasses = [
    solid ? 'solid' : '',
    solid ? 'programs-header' : '',
    searchOpen ? 'searching' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <header ref={headerRef} className={headerClasses}>
      <div className="wrap">
        <nav aria-label="Primary navigation">
          <Link
            className="logo logo--brand-img"
            to="/"
            aria-label="SkillsPath home"
            onClick={() => {
              closeMobileMenu(false);
              setOpenDropdown(null);
              if (location.pathname === '/') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          >
            <img src={skillsPathLogo} alt="SkillsPath" className="logo-img" />
          </Link>

          <div ref={midRef} className="mid">
            <button
              ref={searchBtnRef}
              type="button"
              className="sbtn"
              id="sb"
              aria-label={searchOpen ? 'Close search' : 'Search'}
              aria-expanded={searchOpen}
              aria-controls="sbox"
              onClick={toggleSearch}
            >
              {searchOpen ? (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
              )}
            </button>

            <div className="mid-slot">
              <div className={`links${menuOpen ? ' open' : ''}`} id="lk">
                <div className="mob-head">
                  <span className="mob-title">Menu</span>
                  <button
                    ref={mobileCloseBtnRef}
                    type="button"
                    className="mob-close"
                    aria-label="Close navigation menu"
                    onClick={() => closeMobileMenu(true)}
                  >
                    ×
                  </button>
                </div>

                {/* 1. Home */}
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) => (isActive ? 'is-current' : undefined)}
                  onClick={() => {
                    setOpenDropdown(null);
                    closeMobileMenu(false);
                  }}
                >
                  Home
                </NavLink>

                {/* 2. Our Programs (Click Suggestion Popup, no border) */}
                <div
                  ref={programsWrapRef}
                  className={`ni${isProgramsOpen ? ' open' : ''}`}
                  onBlur={handleDropdownBlur(programsWrapRef, 'programs')}
                >
                  <button
                    ref={programsBtnRef}
                    type="button"
                    className={`nl${isCoursesRoute ? ' is-current' : ''}`}
                    aria-haspopup="menu"
                    aria-expanded={isProgramsOpen}
                    aria-controls="programs-menu"
                    onClick={() => handleToggleDropdown('programs')}
                    onKeyDown={handleTriggerKeyDown('programs', programsMenuRef)}
                  >
                    <span>Our Programs</span>
                    <span className="nl-chev" aria-hidden="true">
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </span>
                  </button>

                  <div
                    ref={programsMenuRef}
                    id="programs-menu"
                    className="dd mega"
                    role="menu"
                    aria-label="Our Programs suggestions"
                    onKeyDown={handleMenuKeyDown(programsMenuRef, programsBtnRef)}
                  >
                    <div className="mcol" id="mc1">
                      <div className="dh">MBA programs</div>
                      {mbaColumn.map((program, idx) => {
                        const pricing = coursesService.getCoursePriceForCountry(program, countryCode);
                        return (
                          <Link
                            key={program.id}
                            role="menuitem"
                            className="di dd-item"
                            style={{ '--i': idx }}
                            to={`/courses/${program.slug}`}
                            tabIndex={isProgramsOpen ? 0 : -1}
                            onClick={() => {
                              setOpenDropdown(null);
                              closeMobileMenu(false);
                            }}
                          >
                            <span className="ic">
                              <LevelIcon level="MBA" />
                            </span>
                            <span>
                              <b>{program.title}</b>
                              <small>
                                {program.months} months ·{' '}
                                {formatCurrencyAmount(pricing.totalFee, countryCode)}
                              </small>
                            </span>
                          </Link>
                        );
                      })}
                      <Link
                        role="menuitem"
                        className="va dd-item"
                        style={{ '--i': mbaColumn.length }}
                        to="/courses?degree=MBA"
                        tabIndex={isProgramsOpen ? 0 : -1}
                        onClick={() => {
                          setOpenDropdown(null);
                          closeMobileMenu(false);
                        }}
                      >
                        View all MBA programs →
                      </Link>
                    </div>

                    <div className="mcol" id="mc2">
                      <div className="dh">Postgraduate diplomas</div>
                      {diplomaColumn.map((program, idx) => {
                        const pricing = coursesService.getCoursePriceForCountry(program, countryCode);
                        return (
                          <Link
                            key={program.id}
                            role="menuitem"
                            className="di dd-item"
                            style={{ '--i': mbaColumn.length + 1 + idx }}
                            to={`/courses/${program.slug}`}
                            tabIndex={isProgramsOpen ? 0 : -1}
                            onClick={() => {
                              setOpenDropdown(null);
                              closeMobileMenu(false);
                            }}
                          >
                            <span className="ic">
                              <LevelIcon level="Diploma" />
                            </span>
                            <span>
                              <b>{program.title}</b>
                              <small>
                                {program.months} months ·{' '}
                                {formatCurrencyAmount(pricing.totalFee, countryCode)}
                              </small>
                            </span>
                          </Link>
                        );
                      })}
                      <Link
                        role="menuitem"
                        className="va dd-item"
                        style={{ '--i': mbaColumn.length + 1 + diplomaColumn.length }}
                        to="/courses?degree=Diploma"
                        tabIndex={isProgramsOpen ? 0 : -1}
                        onClick={() => {
                          setOpenDropdown(null);
                          closeMobileMenu(false);
                        }}
                      >
                        View all diplomas →
                      </Link>
                    </div>

                    <div
                      className="mf dd-item"
                      id="mf"
                      style={{ '--i': mbaColumn.length + diplomaColumn.length + 2 }}
                    >
                      <span className="bd">{FEATURED_PROGRAM.tag}</span>
                      <h4>{FEATURED_PROGRAM.title}</h4>
                      <p>
                        {FEATURED_PROGRAM.months} months, online &amp; hybrid, built for working
                        professionals.
                      </p>
                      <div className="pr">
                        {formatCurrencyAmount(featuredPricing.monthlyEmi, countryCode)}/month
                        <small>
                          0% EMI · total {formatCurrencyAmount(featuredPricing.totalFee, countryCode)}
                        </small>
                      </div>
                      <RippleLink
                        role="menuitem"
                        className="go"
                        rippleTone="brand"
                        href={`/courses/${FEATURED_PROGRAM.slug}`}
                        tabIndex={isProgramsOpen ? 0 : -1}
                        onClick={handleRouteNavigate(`/courses/${FEATURED_PROGRAM.slug}`)}
                      >
                        View course
                      </RippleLink>
                      <Link
                        role="menuitem"
                        className="va"
                        style={{
                          margin: '10px 0 0',
                          padding: '6px 4px',
                          color: '#ffffff',
                          fontSize: '13.5px',
                        }}
                        to="/courses"
                        tabIndex={isProgramsOpen ? 0 : -1}
                        onClick={() => {
                          setOpenDropdown(null);
                          closeMobileMenu(false);
                        }}
                      >
                        Browse all {PROGRAMS.length} programmes →
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Mobile Collapsible Our Programs Suggestions */}
                <div className="mob-prog-wrap">
                  <button
                    type="button"
                    className={`mob-prog-toggle${mobileProgramsOpen ? ' is-open' : ''}`}
                    aria-expanded={mobileProgramsOpen}
                    aria-controls="mob-programs-list"
                    onClick={() => setMobileProgramsOpen((prev) => !prev)}
                  >
                    <span>Our Programs</span>
                    <span className="mob-prog-chev" aria-hidden="true">
                      {mobileProgramsOpen ? '−' : '+'}
                    </span>
                  </button>
                  <div
                    id="mob-programs-list"
                    className="mob-prog-list"
                    hidden={!mobileProgramsOpen}
                  >
                    {PROGRAMS.slice(0, 6).map((program) => {
                      const pricing = coursesService.getCoursePriceForCountry(program, countryCode);
                      return (
                        <Link
                          key={program.id}
                          to={`/courses/${program.slug}`}
                          className="mob-prog-item"
                          onClick={() => closeMobileMenu(false)}
                        >
                          <span>{program.title}</span>
                          <small>
                            {program.months} mo ·{' '}
                            {formatCurrencyAmount(pricing.totalFee, countryCode)}
                          </small>
                        </Link>
                      );
                    })}
                    <Link
                      to="/courses"
                      className="mob-prog-all"
                      onClick={() => closeMobileMenu(false)}
                    >
                      View all {PROGRAMS.length} programmes →
                    </Link>
                  </div>
                </div>

                {/* 3. Admissions */}
                <NavLink
                  to="/admissions"
                  className={({ isActive }) => (isActive ? 'is-current' : undefined)}
                  onClick={() => {
                    setOpenDropdown(null);
                    closeMobileMenu(false);
                  }}
                >
                  Admissions
                </NavLink>

                {/* 4. About Us */}
                <NavLink
                  to="/about"
                  className={({ isActive }) => (isActive ? 'is-current' : undefined)}
                  onClick={() => {
                    setOpenDropdown(null);
                    closeMobileMenu(false);
                  }}
                >
                  About Us
                </NavLink>

                {/* 5. Explore (Desktop Click & Keyboard Dropdown) */}
                <div
                  ref={exploreWrapRef}
                  className={`ni${isExploreOpen ? ' open' : ''}`}
                  onBlur={handleDropdownBlur(exploreWrapRef, 'explore')}
                >
                  <button
                    ref={exploreBtnRef}
                    type="button"
                    className={`nl${isExploreRoute ? ' is-current' : ''}`}
                    aria-haspopup="menu"
                    aria-expanded={isExploreOpen}
                    aria-controls="explore-menu"
                    onClick={() => handleToggleDropdown('explore')}
                    onKeyDown={handleTriggerKeyDown('explore', exploreMenuRef)}
                  >
                    <span>Explore</span>
                    <span className="nl-chev" aria-hidden="true">
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </span>
                  </button>
                  <div
                    ref={exploreMenuRef}
                    id="explore-menu"
                    className="dd more"
                    role="menu"
                    aria-label="Explore secondary information"
                    onKeyDown={handleMenuKeyDown(exploreMenuRef, exploreBtnRef)}
                  >
                    {EXPLORE_NAV_ITEMS.map((item, idx) => (
                      <Link
                        key={item.href}
                        role="menuitem"
                        className={`di dd-item${location.pathname === item.href ? ' is-current' : ''}`}
                        style={{ '--i': idx }}
                        to={item.href}
                        tabIndex={isExploreOpen ? 0 : -1}
                        onClick={() => {
                          setOpenDropdown(null);
                          closeMobileMenu(false);
                        }}
                      >
                        <span className="ic">
                          <ExploreIcon name={item.icon} />
                        </span>
                        <span>
                          <b>{item.title}</b>
                          <small>{item.subtitle}</small>
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Mobile Collapsible Explore Menu */}
                <div className="mob-prog-wrap">
                  <button
                    type="button"
                    className={`mob-prog-toggle${mobileExploreOpen ? ' is-open' : ''}`}
                    aria-expanded={mobileExploreOpen}
                    aria-controls="mob-explore-list"
                    onClick={() => setMobileExploreOpen((prev) => !prev)}
                  >
                    <span>Explore</span>
                    <span className="mob-prog-chev" aria-hidden="true">
                      {mobileExploreOpen ? '−' : '+'}
                    </span>
                  </button>
                  <div
                    id="mob-explore-list"
                    className="mob-prog-list"
                    hidden={!mobileExploreOpen}
                  >
                    {EXPLORE_NAV_ITEMS.map((item) => (
                      <Link
                        key={`mob-${item.href}`}
                        to={item.href}
                        className="mob-prog-item"
                        onClick={() => closeMobileMenu(false)}
                      >
                        <span>{item.title}</span>
                        <small>{item.subtitle}</small>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* 6. Contact */}
                <NavLink
                  to="/contact"
                  className={({ isActive }) => (isActive ? 'is-current' : undefined)}
                  onClick={() => {
                    setOpenDropdown(null);
                    closeMobileMenu(false);
                  }}
                >
                  Contact
                </NavLink>

                <Link
                  className="mob mob-login-link"
                  to={portalTarget}
                  onClick={() => closeMobileMenu(false)}
                >
                  {portalLabel}
                </Link>
              </div>

              <SearchOverlay
                isOpen={searchOpen}
                query={searchQuery}
                onQueryChange={setSearchQuery}
                onClose={closeSearch}
                onSelectProgram={(program) => navigate(`/courses/${program.slug}`)}
                onSelectSection={(href) => navigate(href)}
                containerRef={midRef}
              />
            </div>
          </div>

          <div className="navr">
            <RippleLink
              className="btn ghost btn-login-anim"
              id="login"
              rippleTone="brand"
              href={portalTarget}
              onClick={handleRouteNavigate(portalTarget)}
            >
              <span className="btn-login-ic" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 3.5h3.5a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H11" />
                  <path d="M8.5 13.5L12 10 8.5 6.5" />
                  <path d="M3 10h9" />
                </svg>
              </span>
              <span>{portalLabel}</span>
            </RippleLink>
            <RippleLink
              className="btn pri"
              href={applyTarget}
              onClick={handleRouteNavigate(applyTarget)}
            >
              Apply Now
            </RippleLink>
            <button
              ref={burgerBtnRef}
              type="button"
              className="burger"
              id="bg"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="lk"
              onClick={() => {
                setSearchOpen(false);
                setOpenDropdown(null);
                setMenuOpen((prev) => !prev);
              }}
            >
              {menuOpen ? '×' : '☰'}
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
