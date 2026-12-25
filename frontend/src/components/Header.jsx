import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { MORE_DROPDOWN_LINKS, PRIMARY_NAV_LINKS } from '../data/navigation';
import { FIXED_FEE_CURRENCIES, getFee } from '../data/fees.config';
import { enrichCourseTaxonomy, usePublishedCourses } from '../services/domainServices';
import { usePlatform } from '../context/PlatformContext';
import { formatCurrencyAmount } from '../services/countryCurrencyService';
import BrandLogo from './BrandLogo';
import '../styles/navbar.css';

function getFocusableItems(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll('a[href], button:not([disabled])'));
}

function getUserInitials(fullName) {
  const parts = String(fullName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function CourseFieldIcon({ name = '' }) {
  const key = name.toLowerCase();
  const svgProps = {
    width: 15,
    height: 15,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  };

  if (key.includes('finance') || key.includes('account') || key.includes('fintech')) {
    return (
      <svg {...svgProps}>
        <line x1="12" y1="1" x2="12" y2="23" />
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    );
  }
  if (key.includes('ai') || key.includes('analytics') || key.includes('data')) {
    return (
      <svg {...svgProps}>
        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
        <circle cx="12" cy="12" r="3.5" />
      </svg>
    );
  }
  if (key.includes('market') || key.includes('communicat')) {
    return (
      <svg {...svgProps}>
        <path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6l-5 4H4a1 1 0 0 0-1 1Z" />
        <path d="M16.5 8.5a5 5 0 0 1 0 7" />
        <path d="M19.5 6a8.5 8.5 0 0 1 0 12" />
      </svg>
    );
  }
  if (key.includes('tech') || key.includes('computer') || key.includes('cloud') || key.includes('cyber') || key.includes('software')) {
    return (
      <svg {...svgProps}>
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
      </svg>
    );
  }
  if (key.includes('law') || key.includes('legal') || key.includes('policy')) {
    return (
      <svg {...svgProps}>
        <path d="M12 3v18" />
        <path d="M5 7h14" />
        <path d="M5 7l-3 7h6l-3-7Z" />
        <path d="M19 7l-3 7h6l-3-7Z" />
        <path d="M8 21h8" />
      </svg>
    );
  }
  if (key.includes('health') || key.includes('med') || key.includes('life') || key.includes('bio')) {
    return (
      <svg {...svgProps}>
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
    );
  }
  if (key.includes('design') || key.includes('art') || key.includes('creative')) {
    return (
      <svg {...svgProps}>
        <circle cx="13.5" cy="6.5" r="0.5" fill="currentColor" />
        <circle cx="17.5" cy="10.5" r="0.5" fill="currentColor" />
        <circle cx="8.5" cy="7.5" r="0.5" fill="currentColor" />
        <circle cx="6.5" cy="12.5" r="0.5" fill="currentColor" />
        <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2Z" />
      </svg>
    );
  }
  if (key.includes('manage') || key.includes('business') || key.includes('leader')) {
    return (
      <svg {...svgProps}>
        <rect x="2" y="7" width="20" height="14" rx="2" />
        <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
        <path d="M2 13h20" />
      </svg>
    );
  }
  return (
    <svg {...svgProps}>
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </svg>
  );
}

export default function Header({ alwaysSolid = false, variant = '' }) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    user,
    savedCourses,
    unreadNotificationsCount,
    logoutAuthenticatedUser,
    currencyCode,
    setCurrency,
  } = usePlatform();

  const ctaTarget = user ? '/student/apply' : '/apply';
  const isAuthPage = ['/login', '/register', '/forgot-password'].includes(
    location.pathname.toLowerCase()
  );
  const currentNextParam =
    !isAuthPage ? `${location.pathname}${location.search}` : '';
  const loginHref = currentNextParam
    ? `/login?next=${encodeURIComponent(currentNextParam)}`
    : '/login';
  const registerHref = currentNextParam
    ? `/register?next=${encodeURIComponent(currentNextParam)}`
    : '/register';

  const { courses: publishedCourses, metadata: catalogMetadata } = usePublishedCourses();
  const [scrolled, setScrolled] = useState(false);
  const [programsOpen, setProgramsOpen] = useState(false);
  const [activeNavGroup, setActiveNavGroup] = useState('level:UG');
  const [mobileProgramsOpen, setMobileProgramsOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('q') || '';
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeSearchIdx, setActiveSearchIdx] = useState(-1);

  const dropdownId = useId();
  const searchListId = useId();
  const headerRef = useRef(null);
  const searchWrapRef = useRef(null);
  const searchInputRef = useRef(null);

  const levelNavGroups = useMemo(() => {
    const LEVEL_LABELS = {
      UG: 'UG Programmes',
      PG: 'PG & MBA Programmes',
      Diploma: 'Diploma Programmes',
      Certificate: 'Certificates & Short Courses',
      Doctoral: 'Doctoral Programmes',
      Integrated: 'Integrated Programmes',
    };
    return (catalogMetadata.programmeLevels || []).map((lvl) => ({
      key: `level:${lvl}`,
      kind: 'level',
      value: lvl,
      name: LEVEL_LABELS[lvl] || lvl,
      href: `/courses?programmeLevel=${encodeURIComponent(lvl)}`,
      items: publishedCourses.filter((c) => c.programmeLevel === lvl),
    }));
  }, [catalogMetadata.programmeLevels, publishedCourses]);

  const streamNavGroups = useMemo(
    () =>
      (catalogMetadata.academicStreams || []).map((stream) => ({
        key: `stream:${stream}`,
        kind: 'stream',
        value: stream,
        name: stream,
        href: `/courses?stream=${encodeURIComponent(stream)}`,
        items: publishedCourses.filter((c) => c.academicStream === stream),
      })),
    [catalogMetadata.academicStreams, publishedCourses]
  );

  const allNavGroups = useMemo(
    () => [...levelNavGroups, ...streamNavGroups],
    [levelNavGroups, streamNavGroups]
  );

  const selectedNavGroup = useMemo(() => {
    if (!allNavGroups.length) return null;
    return allNavGroups.find((g) => g.key === activeNavGroup) || allNavGroups[0];
  }, [allNavGroups, activeNavGroup]);

  const searchMatches = useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) return [];
    const tokens = trimmed.split(/\s+/).filter(Boolean);
    const seen = new Set();
    const scored = [];

    for (const raw of publishedCourses) {
      if (raw?.isPublished === false) continue;
      const c = enrichCourseTaxonomy(raw);
      const dedupeKey = String(c.slug || c.id || '').toLowerCase();
      if (!dedupeKey || seen.has(dedupeKey)) continue;

      const levelHint =
        c.programmeLevel === 'UG'
          ? 'ug undergraduate bachelor'
          : c.programmeLevel === 'PG'
            ? 'pg postgraduate master mba'
            : c.programmeLevel === 'Diploma'
              ? 'diploma'
              : c.programmeLevel === 'Certificate'
                ? 'certificate short course'
                : '';

      const primaryText = `${c.title || ''} ${c.specialization || ''} ${c.field || ''} ${c.academicStream || ''} ${c.programmeLevel || ''} ${c.programme || ''} ${c.degree || ''} ${c.level || ''} ${levelHint}`.toLowerCase();
      const fullBlob = `${primaryText} ${c.university || ''} ${c.tagline || ''} ${c.description || ''}`.toLowerCase();

      if (!tokens.every((t) => fullBlob.includes(t))) continue;
      seen.add(dedupeKey);

      const titleLower = String(c.title || '').toLowerCase();
      let score = 0;
      if (titleLower.startsWith(trimmed)) score += 10;
      else if (titleLower.includes(trimmed)) score += 4;
      if (tokens.every((t) => primaryText.includes(t))) score += 2;
      for (const t of tokens) {
        const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const wordRe = new RegExp(`\\b${escaped}`, 'i');
        if (wordRe.test(titleLower)) score += 8;
        if (wordRe.test(primaryText)) score += 5;
      }
      scored.push({ course: c, score });
    }

    scored.sort((a, b) => b.score - a.score || a.course.title.localeCompare(b.course.title));
    return scored.map((item) => item.course);
  }, [publishedCourses, searchQuery]);

  const searchSuggestions = useMemo(() => searchMatches.slice(0, 6), [searchMatches]);
  const showSearchDropdown = searchOpen && searchQuery.trim().length > 0;
  const dropdownWrapRef = useRef(null);
  const dropdownTriggerRef = useRef(null);
  const dropdownMenuRef = useRef(null);
  const moreWrapRef = useRef(null);
  const moreBtnRef = useRef(null);
  const moreMenuRef = useRef(null);
  const profileWrapRef = useRef(null);
  const profileBtnRef = useRef(null);
  const profileMenuRef = useRef(null);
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
    setProgramsOpen(false);
    setMobileProgramsOpen(false);
    setMoreOpen(false);
    setProfileOpen(false);
    setMenuOpen(false);
    setSearchOpen(false);
    setActiveSearchIdx(-1);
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
    setMobileProgramsOpen(false);
    if (returnFocus) {
      window.requestAnimationFrame(() => burgerBtnRef.current?.focus());
    }
  }, []);

  // Global keyboard shortcuts (Escape + "/" / Cmd+K focus search)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (searchOpen) {
          setSearchOpen(false);
          setActiveSearchIdx(-1);
          return;
        }
        if (programsOpen) {
          setProgramsOpen(false);
          dropdownTriggerRef.current?.focus();
          return;
        }
        if (moreOpen) {
          setMoreOpen(false);
          moreBtnRef.current?.focus();
          return;
        }
        if (profileOpen) {
          setProfileOpen(false);
          profileBtnRef.current?.focus();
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
  }, [searchOpen, programsOpen, moreOpen, profileOpen, menuOpen, closeMobileMenu]);

  // Close Courses, More, Profile & Search dropdowns on outside click
  useEffect(() => {
    if (!programsOpen && !moreOpen && !profileOpen && !searchOpen) return undefined;
    const onMouseDown = (e) => {
      if (searchOpen && searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setSearchOpen(false);
        setActiveSearchIdx(-1);
      }
      if (programsOpen && dropdownWrapRef.current && !dropdownWrapRef.current.contains(e.target)) {
        setProgramsOpen(false);
      }
      if (moreOpen && moreWrapRef.current && !moreWrapRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
      if (profileOpen && profileWrapRef.current && !profileWrapRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [programsOpen, moreOpen, profileOpen, searchOpen]);

  const handleDropdownTriggerKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setMoreOpen(false);
      setProgramsOpen(true);
      window.requestAnimationFrame(() => {
        getFocusableItems(dropdownMenuRef.current)[0]?.focus();
      });
    } else if (event.key === 'ArrowUp' && programsOpen) {
      event.preventDefault();
      const items = getFocusableItems(dropdownMenuRef.current);
      items[items.length - 1]?.focus();
    } else if (event.key === 'Escape' && programsOpen) {
      event.preventDefault();
      setProgramsOpen(false);
    }
  };

  const handleDropdownMenuKeyDown = (event) => {
    const items = getFocusableItems(dropdownMenuRef.current);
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

  const handleMoreMouseEnter = () => {
    window.clearTimeout(hoverTimerRef.current);
    setProgramsOpen(false);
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
    if (showSearchDropdown && activeSearchIdx >= 0 && activeSearchIdx < searchSuggestions.length) {
      const chosen = searchSuggestions[activeSearchIdx];
      setSearchOpen(false);
      setActiveSearchIdx(-1);
      closeMobileMenu(false);
      navigate(`/courses/${chosen.slug}`);
      return;
    }
    setSearchOpen(false);
    setActiveSearchIdx(-1);
    setMoreOpen(false);
    setProfileOpen(false);
    setMenuOpen(false);
    navigate(trimmed ? `/courses?q=${encodeURIComponent(trimmed)}` : '/courses');
  };

  const handleSelectSuggestion = (program) => {
    setSearchOpen(false);
    setActiveSearchIdx(-1);
    closeMobileMenu(false);
    navigate(`/courses/${program.slug}`);
  };

  const handleSearchKeyDown = (e) => {
    if (!showSearchDropdown) return;
    const totalOptions = searchSuggestions.length + (searchMatches.length > 0 ? 1 : 0);
    if (totalOptions === 0) {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setActiveSearchIdx(-1);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSearchIdx((prev) => (prev + 1) % totalOptions);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSearchIdx((prev) => (prev <= 0 ? totalOptions - 1 : prev - 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveSearchIdx(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveSearchIdx(totalOptions - 1);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setSearchOpen(false);
      setActiveSearchIdx(-1);
    }
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    closeMobileMenu(false);
    await logoutAuthenticatedUser();
    const p = location.pathname.toLowerCase();
    if (
      p.startsWith('/student') ||
      p.startsWith('/admin') ||
      p.startsWith('/institution') ||
      p.startsWith('/campus') ||
      p === '/apply'
    ) {
      navigate('/', { replace: true });
    }
  };

  const isAdminOrAdvisor = user?.role === 'admin';
  const isInstitutionAdmin = user?.role === 'institution_admin';
  const profileMenuItems = isInstitutionAdmin
    ? [
        { to: '/institution', label: 'Institution Portal' },
        {
          to: '/institution?tab=notifications',
          label: 'Notifications',
          badge: unreadNotificationsCount > 0 ? unreadNotificationsCount : 0,
        },
        { to: '/contact', label: 'Help & Support' },
      ]
    : isAdminOrAdvisor
      ? [
          { to: '/admin', label: 'Admissions Admin' },
          { to: '/student/profile', label: 'My Profile' },
          {
            to: '/student/notifications',
            label: 'Notifications',
            badge: unreadNotificationsCount > 0 ? unreadNotificationsCount : 0,
          },
          { to: '/contact', label: 'Help & Support' },
        ]
      : [
          { to: '/student', label: 'My Dashboard' },
          { to: '/student/profile', label: 'My Profile' },
          {
            to: '/student/saved',
            label: 'Saved Programmes',
            badge: savedCourses?.length > 0 ? savedCourses.length : 0,
          },
          { to: '/student/applications', label: 'My Applications' },
          { to: '/student/settings', label: 'Account Settings' },
        ];

  const isCandidate = user?.role === 'student';
  const contactsVerified = Boolean(user?.emailVerified && user?.mobileVerified);
  const accountStatusLabel = user?.status === 'suspended'
    ? 'Account suspended'
    : isCandidate
      ? contactsVerified
        ? 'Active · Verified contacts'
        : 'Active · Verification pending'
      : 'Active';

  const handleProfileTriggerKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setProfileOpen(true);
      window.requestAnimationFrame(() => {
        getFocusableItems(profileMenuRef.current)[0]?.focus();
      });
    } else if (e.key === 'Escape' && profileOpen) {
      e.preventDefault();
      setProfileOpen(false);
    }
  };

  const handleProfileMenuKeyDown = (e) => {
    const items = getFocusableItems(profileMenuRef.current);
    if (!items.length) return;
    const idx = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(idx + 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(idx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setProfileOpen(false);
      profileBtnRef.current?.focus();
    }
  };

  const headerClasses = [
    'su-navbar',
    alwaysSolid ? 'solid' : '',
    alwaysSolid ? 'programs-header' : '',
    variant === 'home' ? 'su-header sh-nav' : '',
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
                setProgramsOpen(false);
                setMoreOpen(false);
                closeMobileMenu(false);
                if (location.pathname === '/') {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
            >
              <BrandLogo />
            </Link>

            {/* 2. Middle Inline Smart Search Bar */}
            <div ref={searchWrapRef} className="su-nav-search-wrap">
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
                  role="combobox"
                  aria-expanded={showSearchDropdown}
                  aria-controls={searchListId}
                  aria-autocomplete="list"
                  aria-activedescendant={
                    showSearchDropdown && activeSearchIdx >= 0
                      ? `${searchListId}-opt-${activeSearchIdx}`
                      : undefined
                  }
                  className="su-nav-search-input"
                  placeholder="Search programmes, AI, UG, Commerce…"
                  aria-label="Search programmes, fields, specializations, or levels"
                  autoComplete="off"
                  value={searchQuery}
                  onFocus={() => {
                    if (searchQuery.trim()) setSearchOpen(true);
                  }}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                    setActiveSearchIdx(-1);
                  }}
                  onKeyDown={handleSearchKeyDown}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="su-nav-search-clear"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchOpen(false);
                      setActiveSearchIdx(-1);
                      searchInputRef.current?.focus();
                    }}
                  >
                    ×
                  </button>
                )}
              </form>

              {showSearchDropdown && (
                <div
                  id={searchListId}
                  role="listbox"
                  aria-label="Programme search suggestions"
                  className="su-nav-search-panel"
                >
                  {searchSuggestions.length > 0 ? (
                    <>
                      <div className="su-nav-search-head">
                        <span>Matching Programmes</span>
                        <span>{searchMatches.length} found</span>
                      </div>
                      <div className="su-nav-search-list">
                        {searchSuggestions.map((program, idx) => {
                          const isHighlighted = idx === activeSearchIdx;
                          const feeAmount = getFee(program.id, currencyCode);
                          return (
                            <button
                              key={program.slug || program.id}
                              id={`${searchListId}-opt-${idx}`}
                              type="button"
                              role="option"
                              aria-selected={isHighlighted}
                              className={`su-nav-search-item${isHighlighted ? ' is-highlighted' : ''}`}
                              onMouseEnter={() => setActiveSearchIdx(idx)}
                              onClick={() => handleSelectSuggestion(program)}
                            >
                              <div className="su-nav-search-item-title">{program.title}</div>
                              <div className="su-nav-search-item-meta">
                                <span>{program.programmeLevel || program.degree || program.level}</span>
                                <span aria-hidden="true">·</span>
                                <span>{program.academicStream || program.field}</span>
                                {program.university && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>{program.university}</span>
                                  </>
                                )}
                                <span aria-hidden="true">·</span>
                                <span>{program.months}m</span>
                                {feeAmount > 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>{formatCurrencyAmount(feeAmount, currencyCode)}</span>
                                  </>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      <Link
                        id={`${searchListId}-opt-${searchSuggestions.length}`}
                        role="option"
                        aria-selected={activeSearchIdx === searchSuggestions.length}
                        to={`/courses?q=${encodeURIComponent(searchQuery.trim())}`}
                        className={`su-nav-search-viewall${
                          activeSearchIdx === searchSuggestions.length ? ' is-highlighted' : ''
                        }`}
                        onClick={() => {
                          setSearchOpen(false);
                          setActiveSearchIdx(-1);
                        }}
                      >
                        <span>
                          View all {searchMatches.length} result{searchMatches.length === 1 ? '' : 's'} for &ldquo;{searchQuery.trim()}&rdquo;
                        </span>
                        <span aria-hidden="true">→</span>
                      </Link>
                    </>
                  ) : (
                    <div className="su-nav-search-empty">
                      <p>
                        No published programmes match &ldquo;{searchQuery.trim()}&rdquo;.
                      </p>
                      <small>
                        Try searching by title, academic field (e.g. AI, Commerce), or level (e.g. UG, PG).
                      </small>
                      <Link
                        to="/courses"
                        className="su-nav-search-viewall"
                        onClick={() => setSearchOpen(false)}
                      >
                        <span>Browse all {publishedCourses.length} programmes</span>
                        <span aria-hidden="true">→</span>
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 3. Desktop Links: Courses (Dropdown) | Admissions | Why SkillPath | More ▾ */}
            <div className="su-nav-links">
              {PRIMARY_NAV_LINKS.map((item) => {
                const isActive = location.pathname.startsWith(item.matchPrefix);

                if (item.href === '/courses') {
                  return (
                    <div
                      key={item.href}
                      ref={dropdownWrapRef}
                      className={`ls-nav-dd-wrap${programsOpen ? ' is-open' : ''}`}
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
                        className={`su-nav-link ls-nav-dd-btn${isActive ? ' is-active' : ''}`}
                        aria-haspopup="menu"
                        aria-expanded={programsOpen}
                        aria-controls={dropdownId}
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => {
                          setMoreOpen(false);
                          setProgramsOpen((prev) => !prev);
                        }}
                        onKeyDown={handleDropdownTriggerKeyDown}
                      >
                        <span>{item.label}</span>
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
                          <div className="ls-nav-dd-inner">
                            <div className="ls-nav-dd-split">
                              <div className="ls-nav-dd-fields" role="tablist" aria-label="Programme levels and academic streams">
                                <div className="ls-nav-dd-col-label">Programme Levels</div>
                                {levelNavGroups.map((group) => {
                                  const isGroupActive = selectedNavGroup?.key === group.key;
                                  return (
                                    <button
                                      key={group.key}
                                      type="button"
                                      role="tab"
                                      aria-selected={isGroupActive}
                                      className={`ls-nav-dd-field-btn${isGroupActive ? ' is-active' : ''}`}
                                      onMouseEnter={() => setActiveNavGroup(group.key)}
                                      onFocus={() => setActiveNavGroup(group.key)}
                                      onClick={() => setActiveNavGroup(group.key)}
                                    >
                                      <span className="ls-nav-dd-field-left">
                                        <span className="ls-nav-dd-field-icon">
                                          <CourseFieldIcon name={group.value} />
                                        </span>
                                        <span className="ls-nav-dd-field-name">{group.name}</span>
                                      </span>
                                      <span className="ls-nav-dd-field-count">{group.items.length}</span>
                                    </button>
                                  );
                                })}

                                {streamNavGroups.length > 0 && (
                                  <div className="ls-nav-dd-col-label" style={{ marginTop: 10 }}>
                                    Academic Streams
                                  </div>
                                )}
                                {streamNavGroups.map((group) => {
                                  const isGroupActive = selectedNavGroup?.key === group.key;
                                  return (
                                    <button
                                      key={group.key}
                                      type="button"
                                      role="tab"
                                      aria-selected={isGroupActive}
                                      className={`ls-nav-dd-field-btn${isGroupActive ? ' is-active' : ''}`}
                                      onMouseEnter={() => setActiveNavGroup(group.key)}
                                      onFocus={() => setActiveNavGroup(group.key)}
                                      onClick={() => setActiveNavGroup(group.key)}
                                    >
                                      <span className="ls-nav-dd-field-left">
                                        <span className="ls-nav-dd-field-icon">
                                          <CourseFieldIcon name={group.name} />
                                        </span>
                                        <span className="ls-nav-dd-field-name">{group.name}</span>
                                      </span>
                                      <span className="ls-nav-dd-field-count">{group.items.length}</span>
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="ls-nav-dd-courses" role="tabpanel">
                                <div className="ls-nav-dd-courses-head">
                                  <div>
                                    <div className="ls-nav-dd-col-label">Available Programmes</div>
                                    <h3 className="ls-nav-dd-active-title">
                                      {selectedNavGroup?.name || 'All Programmes'}
                                    </h3>
                                  </div>
                                  {selectedNavGroup && (
                                    <Link
                                      to={selectedNavGroup.href}
                                      className="ls-nav-dd-footlink"
                                      onClick={() => {
                                        setProgramsOpen(false);
                                        closeMobileMenu(false);
                                      }}
                                    >
                                      Explore {selectedNavGroup.value} ({selectedNavGroup.items.length}) →
                                    </Link>
                                  )}
                                </div>

                                <div className="ls-nav-dd-grid">
                                  {(selectedNavGroup?.items || publishedCourses).map((program) => (
                                    <Link
                                      key={program.id}
                                      role="menuitem"
                                      to={`/courses/${program.slug}`}
                                      className="ls-nav-dd-item"
                                      onClick={() => {
                                        setProgramsOpen(false);
                                        closeMobileMenu(false);
                                      }}
                                    >
                                      <strong>{program.title}</strong>
                                      <span>
                                        {program.programmeLevel ? `${program.programmeLevel} · ` : ''}
                                        {program.programme ? `${program.programme} · ` : ''}
                                        {program.university ? `${program.university} · ` : ''}
                                        {program.months}m ·{' '}
                                        {formatCurrencyAmount(
                                          getFee(program.id, currencyCode),
                                          currencyCode
                                        )}
                                      </span>
                                    </Link>
                                  ))}
                                </div>
                              </div>
                            </div>

                            <div className="ls-nav-dd-foot">
                              <Link
                                role="menuitem"
                                to="/courses"
                                className="ls-nav-dd-footlink"
                                onClick={() => {
                                  setProgramsOpen(false);
                                  closeMobileMenu(false);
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
                                  closeMobileMenu(false);
                                }}
                              >
                                About SkillsPath →
                              </Link>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <NavLink
                    key={item.href}
                    to={item.href}
                    className={({ isActive: linkActive }) =>
                      `su-nav-link${linkActive || isActive ? ' is-active' : ''}`
                    }
                    onClick={() => {
                      setProgramsOpen(false);
                      setMoreOpen(false);
                    }}
                  >
                    {item.label}
                  </NavLink>
                );
              })}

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

            {/* 4. Right Corner: Logged-out (Login + Sign Up) OR Logged-in Profile Dropdown + Apply Now */}
            <div className="su-nav-right">
              {user ? (
                <div
                  ref={profileWrapRef}
                  className={`su-profile-wrap${profileOpen ? ' is-open' : ''}`}
                  onBlur={(e) => {
                    if (
                      profileOpen &&
                      profileWrapRef.current &&
                      !profileWrapRef.current.contains(e.relatedTarget)
                    ) {
                      setProfileOpen(false);
                    }
                  }}
                >
                  <button
                    ref={profileBtnRef}
                    type="button"
                    className="su-profile-btn"
                    aria-haspopup="menu"
                    aria-expanded={profileOpen}
                    aria-controls="su-profile-menu"
                    aria-label={`Account menu for ${user.fullName || user.email || 'user'}`}
                    onClick={() => {
                      setProgramsOpen(false);
                      setMoreOpen(false);
                      setProfileOpen((prev) => !prev);
                    }}
                    onKeyDown={handleProfileTriggerKeyDown}
                  >
                    <span className="su-profile-avatar" aria-hidden="true">
                      {user.avatarUrl ? (
                        <img src={user.avatarUrl} alt="" />
                      ) : (
                        getUserInitials(user.fullName)
                      )}
                      {unreadNotificationsCount > 0 && (
                        <span className="su-profile-dot" aria-hidden="true" />
                      )}
                    </span>
                  </button>

                  {profileOpen && (
                    <div
                      ref={profileMenuRef}
                      id="su-profile-menu"
                      className="su-profile-menu"
                      role="menu"
                      aria-label="Account menu"
                      onKeyDown={handleProfileMenuKeyDown}
                    >
                      <div className="su-profile-menu-head">
                        <div className="su-profile-menu-name">{user.fullName || 'SkillsPath User'}</div>
                        <div className="su-profile-menu-email">{user.email}</div>
                        <div
                          className="su-profile-menu-status"
                          style={{
                            marginTop: '6px',
                            display: 'inline-block',
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: isCandidate && !contactsVerified ? '#fef3c7' : '#dcfce7',
                            color: isCandidate && !contactsVerified ? '#92400e' : '#166534',
                          }}
                        >
                          {accountStatusLabel}
                        </div>
                      </div>

                      <div className="su-profile-menu-list">
                        {profileMenuItems.map((item) => (
                          <Link
                            key={`${item.to}-${item.label}`}
                            to={item.to}
                            role="menuitem"
                            className={`su-profile-menu-item${
                              `${location.pathname}${location.search}` === item.to ? ' is-active' : ''
                            }`}
                            onClick={() => setProfileOpen(false)}
                          >
                            <span>{item.label}</span>
                            {item.badge > 0 && (
                              <span className="su-profile-badge">{item.badge}</span>
                            )}
                          </Link>
                        ))}
                      </div>

                      <hr className="su-more-divider" />

                      <button
                        type="button"
                        role="menuitem"
                        className="su-profile-menu-item su-profile-logout"
                        onClick={handleLogout}
                      >
                        <span>Logout</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <Link
                    className="su-nav-login"
                    to={loginHref}
                    onClick={() => closeMobileMenu(false)}
                  >
                    <span>Login</span>
                  </Link>
                  <Link
                    className="su-nav-signup"
                    to={registerHref}
                    onClick={() => closeMobileMenu(false)}
                  >
                    <span>Sign Up</span>
                  </Link>
                </>
              )}

              <Link className="su-nav-cta" to={ctaTarget} onClick={() => closeMobileMenu(false)}>
                <span>Apply Now</span>
                <span className="su-nav-cta-arrow" aria-hidden="true">
                  →
                </span>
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
                  setProfileOpen(false);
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
          className={`su-mob-backdrop${variant === 'home' ? ' sh-nav-backdrop' : ''}`}
          aria-hidden="true"
          onClick={() => closeMobileMenu(false)}
        />
      )}

      <div
        id="su-mobile-drawer"
        className={`su-mob-drawer${variant === 'home' ? ' sh-nav-drawer' : ''}`}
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

        <div className="su-mob-search">
          <form
            className="su-mob-search-form"
            role="search"
            aria-label="Search programmes"
            onSubmit={handleSearchSubmit}
          >
            <input
              type="search"
              className="su-nav-search-input su-mob-search-input"
              placeholder="Search programmes, AI, UG, Commerce…"
              aria-label="Search programmes on mobile"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </form>
          {searchQuery.trim().length > 0 && (
            <div className="su-mob-search-results" role="region" aria-label="Mobile search suggestions">
              {searchSuggestions.length > 0 ? (
                <>
                  {searchSuggestions.slice(0, 4).map((program) => (
                    <button
                      key={`mob-s-${program.slug || program.id}`}
                      type="button"
                      className="su-nav-search-item"
                      onClick={() => handleSelectSuggestion(program)}
                    >
                      <div className="su-nav-search-item-title">{program.title}</div>
                      <div className="su-nav-search-item-meta">
                        <span>{program.programmeLevel || program.degree || program.level}</span>
                        <span aria-hidden="true">·</span>
                        <span>{program.academicStream || program.field}</span>
                      </div>
                    </button>
                  ))}
                  <Link
                    to={`/courses?q=${encodeURIComponent(searchQuery.trim())}`}
                    className="su-nav-search-viewall"
                    onClick={() => closeMobileMenu(false)}
                  >
                    <span>View all {searchMatches.length} results</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </>
              ) : (
                <div className="su-nav-search-empty">
                  <p>No programmes match &ldquo;{searchQuery.trim()}&rdquo;.</p>
                </div>
              )}
            </div>
          )}
        </div>

        <nav className="su-mob-list" aria-label="Mobile navigation links">
          {PRIMARY_NAV_LINKS.map((item) => {
            const isActive = location.pathname.startsWith(item.matchPrefix);

            if (item.href === '/courses') {
              return (
                <div key={`mob-${item.href}`} className="ls-mobile-dd-group">
                  <button
                    type="button"
                    className={`su-mob-link ls-mobile-dd-btn${isActive ? ' is-active' : ''}`}
                    aria-expanded={mobileProgramsOpen}
                    onClick={() => setMobileProgramsOpen((prev) => !prev)}
                  >
                    <span>{item.label}</span>
                    <span aria-hidden="true">{mobileProgramsOpen ? '−' : '+'}</span>
                  </button>
                  {mobileProgramsOpen && (
                    <ul className="ls-mobile-sublist">
                      {publishedCourses.map((program) => (
                        <li key={program.id}>
                          <Link
                            to={`/courses/${program.slug}`}
                            className="ls-mobile-sublink"
                            onClick={() => closeMobileMenu(false)}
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
                          onClick={() => closeMobileMenu(false)}
                        >
                          View all {publishedCourses.length} courses →
                        </Link>
                      </li>
                    </ul>
                  )}
                </div>
              );
            }

            return (
              <NavLink
                key={`mob-${item.href}`}
                to={item.href}
                className={({ isActive: linkActive }) =>
                  `su-mob-link${linkActive || isActive ? ' is-active' : ''}`
                }
                onClick={() => closeMobileMenu(false)}
              >
                {item.label}
              </NavLink>
            );
          })}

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
          <div className="su-mob-actions">
            {user ? (
              <>
                <div className="su-mob-user-box">
                  <span className="su-profile-avatar" aria-hidden="true">
                    {getUserInitials(user.fullName)}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div className="su-profile-menu-name">{user.fullName || 'SkillsPath User'}</div>
                    <div className="su-profile-menu-email">{user.email}</div>
                  </div>
                </div>
                {profileMenuItems.map((item) => (
                  <Link
                    key={`mob-acc-${item.to}`}
                    className="su-mob-link"
                    to={item.to}
                    onClick={() => closeMobileMenu(false)}
                  >
                    <span>{item.label}</span>
                    {item.badge > 0 && <span className="su-profile-badge">{item.badge}</span>}
                  </Link>
                ))}
                <button
                  type="button"
                  className="su-nav-login su-nav-login--mob"
                  onClick={handleLogout}
                >
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  className="su-nav-login su-nav-login--mob"
                  to={loginHref}
                  onClick={() => closeMobileMenu(false)}
                >
                  <span>Login</span>
                </Link>
                <Link
                  className="su-nav-login su-nav-login--mob"
                  to={registerHref}
                  onClick={() => closeMobileMenu(false)}
                >
                  <span>Sign Up</span>
                </Link>
              </>
            )}
            <Link className="su-nav-cta" to={ctaTarget} onClick={() => closeMobileMenu(false)}>
              <span>Apply Now</span>
              <span className="su-nav-cta-arrow" aria-hidden="true">
                →
              </span>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
