import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, ExternalLink, LogOut, Menu, X } from 'lucide-react';
import BrandLogo from '../BrandLogo';
import ThemeToggle from './ThemeToggle';
import Header from '../Header';
import Footer from '../Footer';
import StitchDashboardShell from '../student/StitchDashboardShell';
import { useDashboardTheme } from '../../hooks/useDashboardTheme';
import { usePlatform } from '../../context/PlatformContext';
import { fetchNotificationsApi } from '../../api/backendApi';
import { notificationsService } from '../../services/domainServices';
import '../../styles/portalPages.css';

const PENDING_NEXT_KEY = 'skillspath_pending_auth_next';

export function RequireRole({ allowedRoles, children }) {
  const { user, isApiSession, authLoading } = usePlatform();
  const location = useLocation();
  const lowerPath = location.pathname.toLowerCase();
  const isStaffRoute = lowerPath.startsWith('/admin') || lowerPath.startsWith('/institution');

  if (authLoading && !user) {
    return (
      <div style={{ padding: '110px 24px', textAlign: 'center', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
        Verifying your session...
      </div>
    );
  }

  if (!user || (isStaffRoute && !isApiSession)) {
    if (isStaffRoute) {
      return <Navigate to="/admin/login" replace />;
    }
    const targetPath = `${location.pathname}${location.search}`;
    try {
      window.sessionStorage.setItem(PENDING_NEXT_KEY, targetPath);
    } catch {}
    return (
      <Navigate
        to={`/login?next=${encodeURIComponent(targetPath)}`}
        state={{ from: targetPath }}
        replace
      />
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallback =
      user.role === 'institution_admin'
        ? '/institution'
        : user.role === 'admin'
          ? '/admin'
          : '/';
    return <Navigate to={fallback} replace />;
  }

  return children;
}

const ACCOUNT_SECTION_LINKS = [
  { to: '/student', label: 'My Dashboard', end: true },
  { to: '/student/profile', label: 'My Profile' },
  { to: '/student/saved', label: 'Saved Programmes' },
  { to: '/student/applications', label: 'My Applications' },
  { to: '/student/payments', label: 'My Payments' },
  { to: '/student/receipts', label: 'Payment Receipts' },
  { to: '/student/enrollments', label: 'My Enrolments' },
  { to: '/student/courses', label: 'My Learning' },
  { to: '/student/notifications', label: 'Notifications' },
  { to: '/contact', label: 'Help & Support' },
];

export function IntegratedAccountLayout({ title, subtitle, children }) {
  const { user, savedCourses, unreadNotificationsCount } = usePlatform();
  const isAdminOrAdvisor = user?.role === 'admin';

  if (!isAdminOrAdvisor && user?.role === 'student') {
    return (
      <StitchDashboardShell
        heading={title}
        breadcrumb={title}
        unreadCount={unreadNotificationsCount || 0}
        savedCount={Array.isArray(savedCourses) ? savedCourses.length : 0}
      >
        {subtitle && (
          <p className="st-page-subtitle">{subtitle}</p>
        )}
        {children}
      </StitchDashboardShell>
    );
  }

  const links = isAdminOrAdvisor
    ? [
        { to: '/admin', label: 'Admissions Admin' },
        { to: '/student/profile', label: 'My Profile' },
        { to: '/student/notifications', label: 'Notifications' },
        { to: '/contact', label: 'Help & Support' },
      ]
    : ACCOUNT_SECTION_LINKS;

  return (
    <div className="sp-shell">
      <Header alwaysSolid />
      <main id="main-content" className="sp-pub-page">
        <div className="sp-wrap-1180">
          <div className="sp-pub-hero" style={{ padding: '26px 28px', marginBottom: '24px' }}>
            <h1 className="sp-h2" style={{ marginBottom: '6px' }}>{title}</h1>
            {subtitle && (
              <p className="sp-lead" style={{ fontSize: '15px' }}>{subtitle}</p>
            )}
            <nav className="sp-tabs" aria-label="Account sections" style={{ marginTop: '18px', marginBottom: 0 }}>
              {links.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `sp-tab-btn${isActive ? ' is-active' : ''}`}
                  style={{ textDecoration: 'none' }}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
          {children}
        </div>
      </main>
      <Footer variant="stitch" />
    </div>
  );
}

export default function PortalLayout({ title, subtitle, navItems, showCurrency = true, variant = '', children }) {
  const { user, isApiSession, tick, countryConfig, logoutAuthenticatedUser } = usePlatform();
  const themeScope = user?.role === 'student' ? 'learner' : 'admin';
  const { theme, isDark, setTheme } = useDashboardTheme(themeScope);
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [apiNotifications, setApiNotifications] = useState([]);

  useEffect(() => {
    let cancelled = false;
    if (isApiSession && user) {
      fetchNotificationsApi()
        .then((list) => {
          if (!cancelled) setApiNotifications(list);
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [isApiSession, user, tick]);

  const notifications = isApiSession
    ? apiNotifications
    : user
      ? notificationsService.listForUser(user.id)
      : [];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleLogout = async () => {
    const wasStaff = ['admin', 'institution_admin'].includes(user?.role);
    await logoutAuthenticatedUser();
    navigate(wasStaff ? '/admin/login' : '/login');
  };

  const initials = (user?.fullName || 'AD')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'AD';

  const roleLabel =
    user?.role === 'institution_admin'
      ? user?.assignedInstitution?.name || 'Institution Admin'
      : user?.isSuperAdmin
        ? 'Super Admin'
        : user?.role || 'Staff';

  return (
    <div className={`sp-portal-wrap${variant ? ` sp-portal-wrap--${variant}` : ''}`} data-theme={theme}>
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            backdropFilter: 'blur(2px)',
            zIndex: 55,
          }}
        />
      )}
      <aside className={`sp-portal-aside${sidebarOpen ? ' is-open' : ''}`} aria-label="Portal navigation">
        <div className="sp-portal-brand">
          <Link to="/" className="sp-portal-logo" onClick={() => setSidebarOpen(false)}>
            <BrandLogo tone={isDark ? 'inverse' : 'brand'} />
          </Link>
          <button
            type="button"
            className="sp-portal-burger"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close portal menu"
          >
            <X size={16} />
          </button>
        </div>

        <div className="sp-portal-user-card">
          <div className="sp-portal-avatar" aria-hidden="true">
            {initials}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              className="sp-portal-user-name"
              style={{
                fontWeight: 700,
                fontSize: '13.5px',
                color: '#FFFFFF',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {user?.fullName || 'Administrator'}
            </div>
            <div
              className="sp-portal-user-role"
              style={{
                color: '#C4B5FD',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                fontSize: '10.5px',
                fontWeight: 700,
                marginTop: '2px',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {roleLabel}
              {user?.role !== 'institution_admin' ? ` · ${countryConfig.name}` : ''}
              {showCurrency ? ` (${countryConfig.currency})` : ''}
            </div>
          </div>
        </div>

        <nav className="sp-portal-nav">
          {navItems.map((item) =>
            typeof item.onClick === 'function' ? (
              <button
                key={item.id || item.label}
                type="button"
                className={`sp-portal-link${item.active ? ' is-active' : ''}`}
                style={{
                  background: item.active ? undefined : 'transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                  width: '100%',
                }}
                onClick={() => {
                  item.onClick();
                  setSidebarOpen(false);
                }}
              >
                <span className="sp-portal-link-main">
                  {item.icon ? <span className="sp-portal-link-icon">{item.icon}</span> : null}
                  <span>{item.label}</span>
                </span>
                {item.badge ? <span className="sp-portal-nav-badge">{item.badge}</span> : null}
              </button>
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `sp-portal-link${isActive ? ' is-active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <span className="sp-portal-link-main">
                  {item.icon ? <span className="sp-portal-link-icon">{item.icon}</span> : null}
                  <span>{item.label}</span>
                </span>
                {item.badge ? <span className="sp-portal-nav-badge">{item.badge}</span> : null}
              </NavLink>
            )
          )}
        </nav>

        <div
          className="sp-portal-aside-footer"
          style={{
            marginTop: 'auto',
            paddingTop: '14px',
            borderTop: '1px solid rgba(255,255,255,0.08)',
            display: 'grid',
            gap: '8px',
          }}
        >
          <Link to="/" className="sp-portal-link">
            <span className="sp-portal-link-main">
              <span className="sp-portal-link-icon">
                <ArrowLeft size={15} />
              </span>
              <span>Public Website</span>
            </span>
          </Link>
          <button
            type="button"
            className="sp-p-btn sp-p-btn--danger sp-p-btn--sm"
            onClick={handleLogout}
            style={{ width: '100%', justifyContent: 'center' }}
          >
            <LogOut size={14} />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      <div className="sp-portal-content">
        <header className="sp-portal-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <button
              type="button"
              className="sp-portal-burger"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label="Open portal navigation"
            >
              <Menu size={16} />
              <span>Menu</span>
            </button>
            <div style={{ minWidth: 0 }}>
              <h1 className="sp-portal-topbar-title">{title}</h1>
              {subtitle && <p className="sp-portal-topbar-sub">{subtitle}</p>}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0, flexWrap: 'wrap' }}>
            <ThemeToggle theme={theme} onChange={setTheme} />
            {unreadCount > 0 && (() => {
              const notifNav = navItems.find((item) => item.id === 'notifications' && typeof item.onClick === 'function');
              if (notifNav) {
                return (
                  <button
                    type="button"
                    className="sp-status-pill sp-status-pill--submitted"
                    style={{ cursor: 'pointer', border: 'none' }}
                    onClick={notifNav.onClick}
                  >
                    <Bell size={13} />
                    <span>
                      {unreadCount} unread alert{unreadCount === 1 ? '' : 's'}
                    </span>
                  </button>
                );
              }
              return (
                <span className="sp-status-pill sp-status-pill--submitted">
                  <Bell size={13} />
                  <span>
                    {unreadCount} unread alert{unreadCount === 1 ? '' : 's'}
                  </span>
                </span>
              );
            })()}
            <Link to="/courses" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm">
              <span>Browse Courses</span>
              <ExternalLink size={13} />
            </Link>
          </div>
        </header>

        <main id="main-content" className="sp-portal-body">
          {children}
        </main>
      </div>
    </div>
  );
}
