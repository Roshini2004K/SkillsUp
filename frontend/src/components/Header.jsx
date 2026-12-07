import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FEATURED_PROGRAM,
  PROGRAMS,
  TAG_RANK,
  computeMonthlyEmi,
  formatINR,
} from '../data/programs';
import { MORE_NAV_ITEMS, PRIMARY_NAV_LINKS } from '../data/navigation';
import skillsPathLogo from '../assets/brand/skillspath-logo.png';
import SearchOverlay from './SearchOverlay';
import RippleLink from './RippleLink';

function MoreIcon({ name }) {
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

function getFocusableMenuItems(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll('a[href], button:not([disabled])'));
}

export default function Header({
  isProgramsPage = false,
  activeSection = '',
  openDropdown,
  onOpenDropdownChange,
  programsButtonLabel,
  onSelectProgram,
  onSelectLevel,
}) {
  const [solid, setSolid] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileProgramsOpen, setMobileProgramsOpen] = useState(false);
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
  const moreWrapRef = useRef(null);
  const moreBtnRef = useRef(null);
  const moreMenuRef = useRef(null);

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

  const featuredEmi = computeMonthlyEmi(FEATURED_PROGRAM.fee, FEATURED_PROGRAM.months);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
    if (returnFocus) {
      window.requestAnimationFrame(() => burgerBtnRef.current?.focus());
    }
  }, []);

  const openSearch = useCallback(() => {
    setSearchOpen(true);
    setMenuOpen(false);
    onOpenDropdownChange(null);
  }, [onOpenDropdownChange]);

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

  const handleToggleDropdown = useCallback(
    (key) => {
      if (searchOpen) {
        setSearchOpen(false);
        setSearchQuery('');
      }
      onOpenDropdownChange(openDropdown === key ? null : key);
    },
    [searchOpen, openDropdown, onOpenDropdownChange]
  );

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
          onOpenDropdownChange(null);
          programsBtnRef.current?.focus();
          return;
        }
        if (openDropdown === 'more') {
          onOpenDropdownChange(null);
          moreBtnRef.current?.focus();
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
  }, [searchOpen, menuOpen, openDropdown, openSearch, closeSearch, closeMobileMenu, onOpenDropdownChange]);

  // Click outside closes Programs / More dropdowns and mobile menu
  useEffect(() => {
    if (!openDropdown && !menuOpen) return undefined;
    const onMouseDown = (e) => {
      if (openDropdown === 'programs' && programsWrapRef.current && !programsWrapRef.current.contains(e.target)) {
        onOpenDropdownChange(null);
      }
      if (openDropdown === 'more' && moreWrapRef.current && !moreWrapRef.current.contains(e.target)) {
        onOpenDropdownChange(null);
      }
      if (menuOpen && headerRef.current && !headerRef.current.contains(e.target)) {
        closeMobileMenu(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [openDropdown, menuOpen, onOpenDropdownChange, closeMobileMenu]);

  // Keyboard navigation inside Explore Programs and More dropdowns
  const handleTriggerKeyDown = (key, menuRef) => (e) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (openDropdown !== key) {
          handleToggleDropdown(key);
        }
        window.requestAnimationFrame(() => {
          const items = getFocusableMenuItems(menuRef.current);
          items[0]?.focus();
        });
      }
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
      onOpenDropdownChange(null);
      triggerRef.current?.focus();
    }
  };

  const handleDropdownBlur = (wrapRef, key) => (e) => {
    if (openDropdown === key && wrapRef.current && !wrapRef.current.contains(e.relatedTarget)) {
      onOpenDropdownChange(null);
    }
  };

  const scrollToHash = useCallback((href) => {
    if (!href || !href.startsWith('#')) return;
    const target = document.querySelector(href);
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleProgramPick = (program, e) => {
    if (e) e.preventDefault();
    onSelectProgram(program);
    onOpenDropdownChange(null);
    closeMobileMenu(false);
    scrollToHash('#programs');
  };

  const handleLevelPick = (level, e) => {
    if (e) e.preventDefault();
    onSelectLevel(level);
    onOpenDropdownChange(null);
    closeMobileMenu(false);
    scrollToHash('#programs');
  };

  const handleAnchorLinkClick = (href) => (e) => {
    e.preventDefault();
    onOpenDropdownChange(null);
    closeMobileMenu(false);
    scrollToHash(href);
  };

  const isProgramsOpen = openDropdown === 'programs';
  const isMoreOpen = openDropdown === 'more';
  const headerClasses = [
    solid ? 'solid' : '',
    solid && isProgramsPage ? 'programs-header' : '',
    searchOpen ? 'searching' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <header ref={headerRef} className={headerClasses}>
      <div className="wrap">
        <nav aria-label="Primary navigation">
          <a
            className="logo logo--brand-img"
            href="#top"
            aria-label="SkillsPath home"
            onClick={(e) => {
              e.preventDefault();
              closeMobileMenu(false);
              onOpenDropdownChange(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <img src={skillsPathLogo} alt="SkillsPath" className="logo-img" />
          </a>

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

                {/* Desktop Explore Programs Dropdown (opens on click + keyboard) */}
                <div
                  ref={programsWrapRef}
                  className={`ni${isProgramsOpen ? ' open' : ''}`}
                  onBlur={handleDropdownBlur(programsWrapRef, 'programs')}
                >
                  <button
                    ref={programsBtnRef}
                    type="button"
                    className={`nl nl-sweep${isProgramsPage || activeSection === 'programs' ? ' is-current' : ''}`}
                    aria-current={isProgramsPage || activeSection === 'programs' ? 'page' : undefined}
                    aria-haspopup="menu"
                    aria-expanded={isProgramsOpen}
                    aria-controls="programs-menu"
                    onClick={() => handleToggleDropdown('programs')}
                    onKeyDown={handleTriggerKeyDown('programs', programsMenuRef)}
                  >
                    <span className="nl-lbl">
                      {isProgramsPage ? 'Explore Programs' : programsButtonLabel}
                    </span>{' '}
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
                    aria-label="Explore Programs"
                    onKeyDown={handleMenuKeyDown(programsMenuRef, programsBtnRef)}
                  >
                    <div className="mcol" id="mc1">
                      <div className="dh">MBA programs</div>
                      {mbaColumn.map((program, idx) => (
                        <a
                          key={program.id}
                          role="menuitem"
                          className="di dd-item"
                          style={{ '--i': idx }}
                          href="#programs"
                          tabIndex={isProgramsOpen ? 0 : -1}
                          onClick={(e) => handleProgramPick(program, e)}
                        >
                          <span className="ic">
                            <LevelIcon level="MBA" />
                          </span>
                          <span>
                            <b>{program.title}</b>
                            <small>
                              {program.months} months · {formatINR(program.fee)}
                            </small>
                          </span>
                        </a>
                      ))}
                      <a
                        role="menuitem"
                        className="va dd-item"
                        style={{ '--i': mbaColumn.length }}
                        href="#programs"
                        tabIndex={isProgramsOpen ? 0 : -1}
                        onClick={(e) => handleLevelPick('MBA', e)}
                      >
                        View all MBA programs →
                      </a>
                    </div>

                    <div className="mcol" id="mc2">
                      <div className="dh">Postgraduate diplomas</div>
                      {diplomaColumn.map((program, idx) => (
                        <a
                          key={program.id}
                          role="menuitem"
                          className="di dd-item"
                          style={{ '--i': mbaColumn.length + 1 + idx }}
                          href="#programs"
                          tabIndex={isProgramsOpen ? 0 : -1}
                          onClick={(e) => handleProgramPick(program, e)}
                        >
                          <span className="ic">
                            <LevelIcon level="Diploma" />
                          </span>
                          <span>
                            <b>{program.title}</b>
                            <small>
                              {program.months} months · {formatINR(program.fee)}
                            </small>
                          </span>
                        </a>
                      ))}
                      <a
                        role="menuitem"
                        className="va dd-item"
                        style={{ '--i': mbaColumn.length + 1 + diplomaColumn.length }}
                        href="#programs"
                        tabIndex={isProgramsOpen ? 0 : -1}
                        onClick={(e) => handleLevelPick('Diploma', e)}
                      >
                        View all diplomas →
                      </a>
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
                        {formatINR(featuredEmi)}/month
                        <small>0% EMI · total {formatINR(FEATURED_PROGRAM.fee)}</small>
                      </div>
                      <RippleLink
                        role="menuitem"
                        className="go"
                        rippleTone="brand"
                        href="#apply"
                        tabIndex={isProgramsOpen ? 0 : -1}
                        onClick={handleAnchorLinkClick('#apply')}
                      >
                        Apply now
                      </RippleLink>
                    </div>
                  </div>
                </div>

                {/* Mobile Expandable Explore Programs Dropdown */}
                <div className="mob-prog-wrap">
                  <button
                    type="button"
                    className={`mob-prog-toggle${mobileProgramsOpen ? ' is-open' : ''}`}
                    aria-expanded={mobileProgramsOpen}
                    aria-controls="mob-programs-list"
                    onClick={() => setMobileProgramsOpen((prev) => !prev)}
                  >
                    <span>Explore Programs</span>
                    <span className="mob-prog-chev" aria-hidden="true">
                      {mobileProgramsOpen ? '−' : '+'}
                    </span>
                  </button>
                  <div
                    id="mob-programs-list"
                    className="mob-prog-list"
                    hidden={!mobileProgramsOpen}
                  >
                    {PROGRAMS.slice(0, 6).map((program) => (
                      <a
                        key={program.id}
                        href="#programs"
                        className="mob-prog-item"
                        onClick={(e) => handleProgramPick(program, e)}
                      >
                        <span>{program.title}</span>
                        <small>
                          {program.months} mo · {formatINR(program.fee)}
                        </small>
                      </a>
                    ))}
                    <a
                      href="#programs"
                      className="mob-prog-all"
                      onClick={(e) => handleLevelPick('All', e)}
                    >
                      View all {PROGRAMS.length} programs →
                    </a>
                  </div>
                </div>

                {PRIMARY_NAV_LINKS.map((link) => {
                  const isActive = activeSection === link.sectionId;
                  return (
                    <a
                      key={link.href}
                      href={link.href}
                      className={isActive ? 'is-current' : undefined}
                      aria-current={isActive ? 'location' : undefined}
                      onClick={handleAnchorLinkClick(link.href)}
                    >
                      {link.label}
                    </a>
                  );
                })}

                <div
                  ref={moreWrapRef}
                  className={`ni${isMoreOpen ? ' open' : ''}`}
                  onBlur={handleDropdownBlur(moreWrapRef, 'more')}
                >
                  <button
                    ref={moreBtnRef}
                    type="button"
                    className="nl"
                    aria-haspopup="menu"
                    aria-expanded={isMoreOpen}
                    aria-controls="more-menu"
                    onClick={() => handleToggleDropdown('more')}
                    onKeyDown={handleTriggerKeyDown('more', moreMenuRef)}
                  >
                    More{' '}
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </button>
                  <div
                    ref={moreMenuRef}
                    id="more-menu"
                    className="dd more"
                    role="menu"
                    aria-label="More sections"
                    onKeyDown={handleMenuKeyDown(moreMenuRef, moreBtnRef)}
                  >
                    {MORE_NAV_ITEMS.map((item, idx) => (
                      <a
                        key={item.href}
                        role="menuitem"
                        className="di dd-item"
                        style={{ '--i': idx }}
                        href={item.href}
                        tabIndex={isMoreOpen ? 0 : -1}
                        onClick={handleAnchorLinkClick(item.href)}
                      >
                        <span className="ic">
                          <MoreIcon name={item.icon} />
                        </span>
                        <span>
                          <b>{item.title}</b>
                          <small>{item.subtitle}</small>
                        </span>
                      </a>
                    ))}
                  </div>
                </div>

                {MORE_NAV_ITEMS.map((item) => (
                  <a
                    key={`mob-${item.href}`}
                    className="mob"
                    href={item.href}
                    onClick={handleAnchorLinkClick(item.href)}
                  >
                    {item.title}
                  </a>
                ))}
                <a
                  className="mob mob-login-link"
                  href="#apply"
                  onClick={handleAnchorLinkClick('#apply')}
                >
                  Login
                </a>
              </div>

              <SearchOverlay
                isOpen={searchOpen}
                query={searchQuery}
                onQueryChange={setSearchQuery}
                onClose={closeSearch}
                onSelectProgram={(program) => handleProgramPick(program)}
                onSelectSection={scrollToHash}
                containerRef={midRef}
              />
            </div>
          </div>

          <div className="navr">
            <RippleLink
              className="btn ghost btn-login-anim"
              id="login"
              rippleTone="brand"
              href="#apply"
              onClick={handleAnchorLinkClick('#apply')}
            >
              <span className="btn-login-ic" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 3.5h3.5a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H11" />
                  <path d="M8.5 13.5L12 10 8.5 6.5" />
                  <path d="M3 10h9" />
                </svg>
              </span>
              <span>Login</span>
            </RippleLink>
            <RippleLink
              className="btn pri"
              href="#apply"
              onClick={handleAnchorLinkClick('#apply')}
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
                onOpenDropdownChange(null);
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
