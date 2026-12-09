import { useState } from 'react';
import { Link, Navigate, NavLink, useLocation, useNavigate } from 'react-router-dom';
import skillsPathLogo from '../../assets/brand/skillspath-logo.png';
import { usePlatform } from '../../context/PlatformContext';
import { authService, notificationsService } from '../../services/domainServices';
import { resetPlatformDb } from '../../services/platformStore';
import '../../styles/portalPages.css';

const PENDING_NEXT_KEY = 'skillspath_pending_auth_next';

export function RequireRole({ allowedRoles, children }) {
  const { user } = usePlatform();
  const location = useLocation();

  if (!user) {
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
    return <Navigate to="/student" replace />;
  }

  return children;
}

export default function PortalLayout({ title, subtitle, navItems, showCurrency = true, children }) {
  const { user, countryConfig, refresh, logoutAuthenticatedUser } = usePlatform();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const notifications = user ? notificationsService.listForUser(user.id) : [];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleLogout = async () => {
    await logoutAuthenticatedUser();
    navigate('/login');
  };

  const handleResetDemo = () => {
    resetPlatformDb();
    refresh();
    navigate('/login');
  };

  return (
    <div className="sp-portal-wrap">
      <aside className={`sp-portal-aside${sidebarOpen ? ' is-open' : ''}`} aria-label="Portal navigation">
        <div className="sp-portal-brand">
          <Link to="/" className="sp-portal-logo" onClick={() => setSidebarOpen(false)}>
            <img
              src={skillsPathLogo}
              alt="SkillsPath"
              style={{ height: '30px', width: 'auto', filter: 'brightness(0) invert(1)' }}
            />
          </Link>
          <button
            type="button"
            className="sp-portal-burger"
            style={{ color: '#FFFFFF', background: 'transparent', borderColor: 'rgba(255,255,255,0.28)' }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close portal menu"
          >
            ✕
          </button>
        </div>

        <div
          style={{
            padding: '12px',
            borderRadius: '14px',
            background: 'rgba(255,255,255,0.06)',
            fontSize: '13px',
          }}
        >
          <div style={{ fontWeight: 700, fontSize: '14px' }}>{user?.fullName}</div>
          <div style={{ color: '#B7A3FF', textTransform: 'uppercase', fontSize: '11px', marginTop: '2px' }}>
            {user?.role} · {countryConfig.name}{showCurrency ? ` (${countryConfig.currency})` : ''}
          </div>
        </div>

        <nav className="sp-portal-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `sp-portal-link${isActive ? ' is-active' : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              <span>{item.label}</span>
              {item.badge ? (
                <span
                  style={{
                    background: 'rgba(255,255,255,0.18)',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    fontSize: '11px',
                  }}
                >
                  {item.badge}
                </span>
              ) : null}
            </NavLink>
          ))}
        </nav>

        <div style={{ marginTop: 'auto', display: 'grid', gap: '8px' }}>
          <Link to="/" className="sp-portal-link">
            ← Public Website
          </Link>
          <button
            type="button"
            className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
            onClick={handleResetDemo}
          >
            Reset Demo Data
          </button>
          <button
            type="button"
            className="sp-p-btn sp-p-btn--danger sp-p-btn--sm"
            onClick={handleLogout}
          >
            Log out
          </button>
        </div>
      </aside>

      <div className="sp-portal-content">
        <header className="sp-portal-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              className="sp-portal-burger"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label="Open portal navigation"
            >
              ☰ Menu
            </button>
            <div>
              <h1 style={{ margin: 0, fontFamily: 'var(--sp-display)', fontSize: '20px' }}>{title}</h1>
              {subtitle && (
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--sp-muted)' }}>{subtitle}</p>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {unreadCount > 0 && (
              <span className="sp-status-pill sp-status-pill--submitted">
                {unreadCount} unread alert{unreadCount === 1 ? '' : 's'}
              </span>
            )}
            <Link to="/courses" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm">
              Browse Courses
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
