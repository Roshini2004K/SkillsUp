import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { MORE_DROPDOWN_LINKS, PRIMARY_NAV_LINKS } from '../data/navigation';
import { FIXED_FEE_CURRENCIES } from '../data/fees.config';
import { usePlatform } from '../context/PlatformContext';
import skillsPathLogo from '../assets/brand/skillspath-logo.png';
import '../styles/navbar.css';

function getFocusableItems(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll('a[href], button:not([disabled])'));
}

export default function Header({ alwaysSolid = false, variant = '' }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, currencyCode, setCurrency } = usePlatform();

  const ctaTarget = user ? '/student/apply' : '/apply';

  const [scrolled, setScrolled] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('q') || '';
  });

  const headerRef = useRef(null);
  const searchInputRef = useRef(null);
  const moreWrapRef = useRef(null);
  const moreBtnRef = useRef(null);
  const moreMenuRef = useRef(null);
  const burgerBtnRef = useRef(null);
  const mobileCloseBtnRef = useRef(null);
  const hoverTimerRef = useRef(null);

  const isMoreActive = MORE_DROPDOWN_LINKS.some((item) => location.pathname === item.href);

  // Sync URL ?q= with inline navbar search when navigating
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlQ = params.get('q');
    if (location.pathname.startsWith('/courses') && urlQ !== null) {
      setSearchQuery(urlQ);
    }
  }, [location.pathname, location.search]);

  // Close menus on route navigation
  useEffect(() => {
    setMoreOpen(false);
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  // Track subtle shadow after scroll
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Lock body scroll while mobile drawer is open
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

  // Clean up hover close timer on unmount
  useEffect(() => () => window.clearTimeout(hoverTimerRef.current), []);

  const closeMobileMenu = useCallback((returnFocus = false) => {
    setMenuOpen(false);
    if (returnFocus) {
      window.requestAnimationFrame(() => burgerBtnRef.current?.focus());
    }
  }, []);

  // Global keyboard shortcuts (Escape + "/" / Cmd+K focus search)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (moreOpen) {
          setMoreOpen(false);
          moreBtnRef.current?.focus();
          return;
        }
        if (menuOpen) {
          closeMobileMenu(true);
          return;
        }
      }
      const activeTag = document.activeElement?.tagName || '';
      const typing = /INPUT|TEXTAREA|SELECT/.test(activeTag);
      if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        if (searchInputRef.current && window.innerWidth > 700) {
          e.preventDefault();
          searchInputRef.current.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [moreOpen, menuOpen, closeMobileMenu]);

  // Close More dropdown on outside click
  useEffect(() => {
    if (!moreOpen) return undefined;
    const onMouseDown = (e) => {
      if (moreWrapRef.current && !moreWrapRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [moreOpen]);

  const handleMoreMouseEnter = () => {
    window.clearTimeout(hoverTimerRef.current);
    setMoreOpen(true);
  };

  const handleMoreMouseLeave = () => {
    window.clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = window.setTimeout(() => {
      setMoreOpen(false);
    }, 140);
  };

  const handleMoreBlur = (e) => {
    if (moreOpen && moreWrapRef.current && !moreWrapRef.current.contains(e.relatedTarget)) {
      setMoreOpen(false);
    }
  };

  const handleMoreTriggerKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setMoreOpen(true);
      window.requestAnimationFrame(() => {
        getFocusableItems(moreMenuRef.current)[0]?.focus();
      });
    } else if (e.key === 'ArrowUp' && moreOpen) {
      e.preventDefault();
      const items = getFocusableItems(moreMenuRef.current);
      items[items.length - 1]?.focus();
    } else if (e.key === 'Escape' && moreOpen) {
      e.preventDefault();
      setMoreOpen(false);
    }
  };

  const handleMoreMenuKeyDown = (e) => {
    const items = getFocusableItems(moreMenuRef.current);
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
      setMoreOpen(false);
      moreBtnRef.current?.focus();
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setMoreOpen(false);
    setMenuOpen(false);
    navigate(trimmed ? `/courses?q=${encodeURIComponent(trimmed)}` : '/courses');
  };

  const headerClasses = [
    'su-navbar',
    alwaysSolid ? 'solid' : '',
    alwaysSolid ? 'programs-header' : '',
    variant === 'home' ? 'su-header' : '',
    scrolled ? 'is-scrolled' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const renderCurrencySwitcher = (prefix) => (
    <div className="su-currency-section" role="group" aria-label="Currency selector">
      <span className="su-currency-label">Currency</span>
      <div className="su-currency-pills">
        {FIXED_FEE_CURRENCIES.map((cur) => {
          const active = currencyCode === cur;
          return (
            <button
              key={`${prefix}-${cur}`}
              type="button"
              className={`su-currency-pill${active ? ' is-active' : ''}`}
              aria-pressed={active}
              onClick={() => setCurrency(cur)}
            >
              {cur}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <>
      <header ref={headerRef} className={headerClasses}>
        <div className="wrap">
          <nav aria-label="Primary navigation">
            {/* 1. Brand Logo */}
            <Link
              className="logo"
              to="/"
              aria-label="SkillsPath home"
              onClick={() => {
                setMoreOpen(false);
                closeMobileMenu(false);
                if (location.pathname === '/') {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
            >
              <img src={skillsPathLogo} alt="SkillsPath" className="logo-img" />
            </Link>

            {/* 2. Middle Inline Search Bar */}
            <form
              className="su-nav-search"
              role="search"
              aria-label="Search courses and universities"
              onSubmit={handleSearchSubmit}
            >
              <span className="su-nav-search-ic" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
              </span>
              <input
                ref={searchInputRef}
                type="search"
                className="su-nav-search-input"
                placeholder="Search courses, universities…"
                aria-label="Search courses, universities"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="su-nav-search-clear"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchQuery('');
                    searchInputRef.current?.focus();
                  }}
                >
                  ×
                </button>
              )}
            </form>

            {/* 3. Desktop Links: Courses | Admissions | Why SkillPath | More ▾ */}
            <div className="su-nav-links">
              {PRIMARY_NAV_LINKS.map((item) => (
                <NavLink
                  key={item.href}
                  to={item.href}
                  className={({ isActive }) =>
                    `su-nav-link${
                      isActive || location.pathname.startsWith(item.matchPrefix) ? ' is-active' : ''
                    }`
                  }
                  onClick={() => setMoreOpen(false)}
                >
                  {item.label}
                </NavLink>
              ))}

              <div
                ref={moreWrapRef}
                className={`su-more-wrap${moreOpen ? ' is-open' : ''}`}
                onMouseEnter={handleMoreMouseEnter}
                onMouseLeave={handleMoreMouseLeave}
                onBlur={handleMoreBlur}
              >
                <button
                  ref={moreBtnRef}
                  type="button"
                  className={`su-more-btn${isMoreActive ? ' is-active' : ''}`}
                  aria-haspopup="menu"
                  aria-expanded={moreOpen}
                  aria-controls="su-more-menu"
                  onClick={() => setMoreOpen((prev) => !prev)}
                  onKeyDown={handleMoreTriggerKeyDown}
                >
                  <span>More</span>
                  <svg className="su-more-chev" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M6 9l6 6 6-6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>

                <div
                  ref={moreMenuRef}
                  id="su-more-menu"
                  className="su-more-menu"
                  role="menu"
                  aria-label="More navigation and currency"
                  onKeyDown={handleMoreMenuKeyDown}
                >
                  {MORE_DROPDOWN_LINKS.map((item) => (
                    <NavLink
                      key={item.href}
                      to={item.href}
                      role="menuitem"
                      tabIndex={moreOpen ? 0 : -1}
                      className={({ isActive }) => `su-more-item${isActive ? ' is-active' : ''}`}
                      onClick={() => setMoreOpen(false)}
                    >
                      <span>{item.label}</span>
                      <span className="su-more-item-arrow" aria-hidden="true">
                        →
                      </span>
                    </NavLink>
                  ))}

                  <hr className="su-more-divider" />

                  {renderCurrencySwitcher('desktop')}
                </div>
              </div>
            </div>

            {/* 4. Right Corner: Single Get Started button + Hamburger under 980px */}
            <div className="su-nav-right">
              <Link className="su-nav-cta" to={ctaTarget} onClick={() => closeMobileMenu(false)}>
                Get Started
              </Link>

              <button
                ref={burgerBtnRef}
                type="button"
                className="su-nav-burger"
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={menuOpen}
                aria-controls="su-mobile-drawer"
                onClick={() => {
                  setMoreOpen(false);
                  setMenuOpen((prev) => !prev);
                }}
              >
                {menuOpen ? '×' : '☰'}
              </button>
            </div>
          </nav>
        </div>
      </header>

      {/* Mobile Drawer (< 980px) */}
      {menuOpen && (
        <div
          className="su-mob-backdrop"
          aria-hidden="true"
          onClick={() => closeMobileMenu(false)}
        />
      )}

      <div
        id="su-mobile-drawer"
        className="su-mob-drawer"
        hidden={!menuOpen}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
      >
        <div className="su-mob-head">
          <span className="su-mob-title">Menu</span>
          <button
            ref={mobileCloseBtnRef}
            type="button"
            className="su-mob-close"
            aria-label="Close navigation menu"
            onClick={() => closeMobileMenu(true)}
          >
            ×
          </button>
        </div>

        <nav className="su-mob-list" aria-label="Mobile navigation links">
          {PRIMARY_NAV_LINKS.map((item) => (
            <NavLink
              key={`mob-${item.href}`}
              to={item.href}
              className={({ isActive }) =>
                `su-mob-link${
                  isActive || location.pathname.startsWith(item.matchPrefix) ? ' is-active' : ''
                }`
              }
              onClick={() => closeMobileMenu(false)}
            >
              {item.label}
            </NavLink>
          ))}

          <span className="su-mob-group-label">More</span>

          {MORE_DROPDOWN_LINKS.map((item) => (
            <NavLink
              key={`mob-${item.href}`}
              to={item.href}
              className={({ isActive }) => `su-mob-link${isActive ? ' is-active' : ''}`}
              onClick={() => closeMobileMenu(false)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="su-mob-footer">
          {renderCurrencySwitcher('mobile')}
          <Link className="su-nav-cta" to={ctaTarget} onClick={() => closeMobileMenu(false)}>
            Get Started
          </Link>
        </div>
      </div>
    </>
  );
}
