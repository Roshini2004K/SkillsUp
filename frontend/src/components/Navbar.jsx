import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BRAND, NAVBAR_CONFIG } from '../data/degree';
import { usePublishedCourses, coursesService } from '../services/domainServices';
import { usePlatform } from '../context/PlatformContext';
import { formatCurrencyAmount } from '../services/countryCurrencyService';
import BrandLogo from './BrandLogo';

function getMenuItems(el) {
  if (!el) return [];
  return Array.from(el.querySelectorAll('a[href], button:not([disabled])'));
}

export default function Navbar({
  currentRoute,
  onNavigate,
  config = NAVBAR_CONFIG,
  brand = BRAND,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { countryCode, currencyCode } = usePlatform();
  const { courses: publishedCourses } = usePublishedCourses();
  const activePath = currentRoute || location.pathname;
  const [menuOpen, setMenuOpen] = useState(false);
  const [programsOpen, setProgramsOpen] = useState(false);
  const [mobileProgramsOpen, setMobileProgramsOpen] = useState(false);

  const menuId = useId();
  const dropdownId = useId();
  const headerRef = useRef(null);
  const toggleBtnRef = useRef(null);
  const closeBtnRef = useRef(null);
  const dropdownWrapRef = useRef(null);
  const dropdownTriggerRef = useRef(null);
  const dropdownMenuRef = useRef(null);

  const closeMenu = useCallback((returnFocus = false) => {
    setMenuOpen(false);
    setMobileProgramsOpen(false);
    if (returnFocus) {
      window.requestAnimationFrame(() => toggleBtnRef.current?.focus());
    }
  }, []);

  // Lock body scroll while mobile drawer is open
  useEffect(() => {
    if (!menuOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const raf = window.requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });
    return () => {
      window.cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
    };
  }, [menuOpen]);

  // Escape closes dropdown or mobile drawer
  useEffect(() => {
    if (!menuOpen && !programsOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (programsOpen) {
          setProgramsOpen(false);
          dropdownTriggerRef.current?.focus();
        } else if (menuOpen) {
          closeMenu(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, programsOpen, closeMenu]);

  // Outside click closes dropdown & mobile drawer
  useEffect(() => {
    if (!menuOpen && !programsOpen) return undefined;
    const onMouseDown = (event) => {
      if (programsOpen && dropdownWrapRef.current && !dropdownWrapRef.current.contains(event.target)) {
        setProgramsOpen(false);
      }
      if (menuOpen && headerRef.current && !headerRef.current.contains(event.target)) {
        closeMenu(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [menuOpen, programsOpen, closeMenu]);

  const handleLinkClick = (event, href) => {
    setProgramsOpen(false);
    closeMenu(false);
    if (!href || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')) {
      return;
    }

    event.preventDefault();
    if (onNavigate) {
      onNavigate(href);
    } else {
      navigate(href);
    }
  };

  const handleDropdownTriggerKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setProgramsOpen(true);
      window.requestAnimationFrame(() => {
        getMenuItems(dropdownMenuRef.current)[0]?.focus();
      });
    } else if (event.key === 'ArrowUp' && programsOpen) {
      event.preventDefault();
      const items = getMenuItems(dropdownMenuRef.current);
      items[items.length - 1]?.focus();
    }
  };

  const handleDropdownMenuKeyDown = (event) => {
    const items = getMenuItems(dropdownMenuRef.current);
    if (!items.length) return;
    const idx = items.indexOf(document.activeElement);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(idx + 1 + items.length) % items.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(idx - 1 + items.length) % items.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1]?.focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setProgramsOpen(false);
      dropdownTriggerRef.current?.focus();
    }
  };

  return (
    <header ref={headerRef} className="ls-navbar">
      <div className="ls-container ls-navbar-inner">
        <a
          href="/"
          className="ls-brand"
          onClick={(e) => handleLinkClick(e, '/')}
          aria-label={`${brand.name} home`}
        >
          <BrandLogo />
        </a>

        <nav className="ls-nav-desktop" aria-label="Primary navigation">
          <ul className="ls-nav-list">
            {config.links.map((link) => {
              const isActive =
                link.route === '/'
                  ? activePath === '/'
                  : activePath.startsWith(link.route);

              if (link.hasDropdown) {
                return (
                  <li
                    key={link.label}
                    ref={dropdownWrapRef}
                    className="ls-nav-dd-wrap"
                    onBlur={(e) => {
                      if (
                        programsOpen &&
                        dropdownWrapRef.current &&
                        !dropdownWrapRef.current.contains(e.relatedTarget)
                      ) {
                        setProgramsOpen(false);
                      }
                    }}
                  >
                    <button
                      ref={dropdownTriggerRef}
                      type="button"
                      className={`ls-nav-link ls-nav-dd-btn${isActive ? ' is-active' : ''}`}
                      aria-haspopup="menu"
                      aria-expanded={programsOpen}
                      aria-controls={dropdownId}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => setProgramsOpen((prev) => !prev)}
                      onKeyDown={handleDropdownTriggerKeyDown}
                    >
                      <span>{link.label}</span>
                      <svg
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={`ls-nav-chev${programsOpen ? ' is-open' : ''}`}
                        aria-hidden="true"
                      >
                        <path d="M5 7.5L10 12.5L15 7.5" />
                      </svg>
                    </button>

                    {programsOpen && (
                      <div
                        ref={dropdownMenuRef}
                        id={dropdownId}
                        role="menu"
                        aria-label="Explore Programs"
                        className="ls-nav-dd-panel"
                        onKeyDown={handleDropdownMenuKeyDown}
                      >
                        <div className="ls-nav-dd-grid">
                          {publishedCourses.slice(0, 6).map((program) => {
                            const pricing = coursesService.getCoursePriceForCountry(program, countryCode);
                            return (
                            <Link
                              key={program.id}
                              role="menuitem"
                              to={`/courses/${program.slug}`}
                              className="ls-nav-dd-item"
                              onClick={() => {
                                setProgramsOpen(false);
                                closeMenu(false);
                              }}
                            >
                              <strong>{program.title}</strong>
                              <span>
                                {program.months} months ·{' '}
                                {formatCurrencyAmount(pricing.totalFee, currencyCode)}
                              </span>
                            </Link>
                            );
                          })}
                        </div>
                        <div className="ls-nav-dd-foot">
                          <Link
                            role="menuitem"
                            to="/courses"
                            className="ls-nav-dd-footlink"
                            onClick={() => {
                              setProgramsOpen(false);
                              closeMenu(false);
                            }}
                          >
                            All {publishedCourses.length} courses →
                          </Link>
                          <Link
                            role="menuitem"
                            to="/about"
                            className="ls-nav-dd-footlink"
                            onClick={() => {
                              setProgramsOpen(false);
                              closeMenu(false);
                            }}
                          >
                            About SkillsPath →
                          </Link>
                        </div>
                      </div>
                    )}
                  </li>
                );
              }

              return (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className={`ls-nav-link${isActive ? ' is-active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={(e) => handleLinkClick(e, link.href)}
                  >
                    {link.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="ls-nav-actions">
          <a
            href={config.loginHref}
            className="ls-btn ls-btn--ghost ls-btn--login"
            onClick={(e) => handleLinkClick(e, config.loginHref)}
          >
            <span className="ls-login-ic" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 3.5h3.5a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H11" />
                <path d="M8.5 13.5L12 10 8.5 6.5" />
                <path d="M3 10h9" />
              </svg>
            </span>
            <span>{config.loginLabel}</span>
          </a>
          <a
            href={config.ctaHref}
            className="ls-btn ls-btn--gradient"
            onClick={(e) => handleLinkClick(e, config.ctaHref)}
          >
            {config.ctaLabel}
          </a>
        </div>

        <button
          ref={toggleBtnRef}
          type="button"
          className="ls-menu-toggle"
          aria-expanded={menuOpen}
          aria-controls={menuId}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span className={`ls-hamburger${menuOpen ? ' is-open' : ''}`} aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </button>
      </div>

      <div id={menuId} className={`ls-mobile-drawer${menuOpen ? ' is-open' : ''}`} hidden={!menuOpen}>
        <nav aria-label="Mobile navigation" className="ls-container ls-mobile-drawer-inner">
          <div className="ls-drawer-head">
            <span className="ls-drawer-title">Navigation</span>
            <button
              ref={closeBtnRef}
              type="button"
              className="ls-drawer-close"
              aria-label="Close navigation menu"
              onClick={() => closeMenu(true)}
            >
              ×
            </button>
          </div>

          <ul className="ls-mobile-nav-list">
            {config.links.map((link) => {
              const isActive =
                link.route === '/'
                  ? activePath === '/'
                  : activePath.startsWith(link.route);
              if (link.hasDropdown) {
                return (
                  <li key={link.label}>
                    <button
                      type="button"
                      className={`ls-mobile-nav-link ls-mobile-dd-btn${isActive ? ' is-active' : ''}`}
                      aria-expanded={mobileProgramsOpen}
                      onClick={() => setMobileProgramsOpen((prev) => !prev)}
                    >
                      <span>{link.label}</span>
                      <span aria-hidden="true">{mobileProgramsOpen ? '−' : '+'}</span>
                    </button>
                    {mobileProgramsOpen && (
                      <ul className="ls-mobile-sublist">
                        {PROGRAMS.slice(0, 5).map((program) => (
                          <li key={program.id}>
                            <Link
                              to={`/courses/${program.slug}`}
                              className="ls-mobile-sublink"
                              onClick={() => closeMenu(false)}
                            >
                              {program.title} (
                              {formatCurrencyAmount(getFee(program.id, currencyCode), currencyCode)})
                            </Link>
                          </li>
                        ))}
                        <li>
                          <Link
                            to="/courses"
                            className="ls-mobile-sublink ls-mobile-sublink--all"
                            onClick={() => closeMenu(false)}
                          >
                            View all {PROGRAMS.length} courses →
                          </Link>
                        </li>
                      </ul>
                    )}
                  </li>
                );
              }

              return (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className={`ls-mobile-nav-link${isActive ? ' is-active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={(e) => handleLinkClick(e, link.href)}
                  >
                    {link.label}
                  </a>
                </li>
              );
            })}
          </ul>
          <div className="ls-mobile-actions">
            <a
              href={config.loginHref}
              className="ls-btn ls-btn--ghost ls-btn--login"
              onClick={(e) => handleLinkClick(e, config.loginHref)}
            >
              <span className="ls-login-ic" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 3.5h3.5a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H11" />
                  <path d="M8.5 13.5L12 10 8.5 6.5" />
                  <path d="M3 10h9" />
                </svg>
              </span>
              <span>{config.loginLabel}</span>
            </a>
            <a
              href={config.ctaHref}
              className="ls-btn ls-btn--gradient"
              onClick={(e) => handleLinkClick(e, config.ctaHref)}
            >
              {config.ctaLabel}
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
}
