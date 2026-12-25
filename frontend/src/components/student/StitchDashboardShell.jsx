import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  BookOpen,
  Bookmark,
  Compass,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  Settings,
  User,
  X,
} from 'lucide-react';
import BrandLogo from '../BrandLogo';
import ThemeToggle from '../portal/ThemeToggle';
import { useDashboardTheme } from '../../hooks/useDashboardTheme';
import { usePlatform } from '../../context/PlatformContext';
import '../../styles/stitchDashboard.css';

function getInitials(name) {
  const parts = String(name || 'S').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function StitchDashboardShell({
  heading = 'Student Dashboard',
  breadcrumb = 'Student Dashboard',
  unreadCount = 0,
  savedCount = 0,
  appsCount = 0,
  stageBadge = 'Candidate',
  children,
}) {
  const { user, logoutAuthenticatedUser } = usePlatform();
  const { theme, isDark, setTheme } = useDashboardTheme('learner');
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const handleLogout = async () => {
    setProfileOpen(false);
    await logoutAuthenticatedUser();
    navigate('/', { replace: true });
  };

  const navGroups = [
    {
      label: 'OVERVIEW',
      items: [
        {
          to: '/student',
          label: 'Dashboard',
          icon: <LayoutDashboard size={16} />,
          end: true,
        },
      ],
    },
    {
      label: 'MY EDUCATION',
      items: [
        {
          to: '/student/applications',
          label: 'My Applications',
          icon: <FileText size={16} />,
          badge: appsCount > 0 ? appsCount : null,
        },
        {
          to: '/student/saved',
          label: 'Saved Programmes',
          icon: <Bookmark size={16} />,
          badge: savedCount > 0 ? savedCount : null,
        },
        {
          to: '/student/enrollments',
          label: 'My Enrolments',
          icon: <BadgeCheck size={16} />,
        },
        {
          to: '/student/courses',
          label: 'My Learning',
          icon: <BookOpen size={16} />,
        },
      ],
    },
    {
      label: 'FINANCIAL',
      items: [
        {
          to: '/student/payments',
          label: 'My Payments',
          icon: <CreditCard size={16} />,
        },
        {
          to: '/student/receipts',
          label: 'Payment Receipts',
          icon: <Receipt size={16} />,
        },
      ],
    },
    {
      label: 'PERSONAL',
      items: [
        {
          to: '/student/profile',
          label: 'My Profile',
          icon: <User size={16} />,
        },
        {
          to: '/student/notifications',
          label: 'Notifications',
          icon: <Bell size={16} />,
          badge: unreadCount > 0 ? unreadCount : null,
        },
        {
          to: '/student/settings',
          label: 'Account Settings',
          icon: <Settings size={16} />,
        },
      ],
    },
  ];

  return (
    <div className="st-dash-root" data-theme={theme}>
      {sidebarOpen && (
        <div
          className="st-sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        id="desktop-sidebar"
        aria-label="Student Dashboard Navigation"
        className={`st-sidebar${sidebarOpen ? ' is-open' : ''}`}
      >
        <div className="st-sidebar-brand">
          <Link
            to="/"
            onClick={() => setSidebarOpen(false)}
            style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}
          >
            <BrandLogo tone={isDark ? 'inverse' : 'brand'} />
          </Link>
          <button
            type="button"
            className="st-sidebar-close-btn"
            aria-label="Close dashboard navigation"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={16} />
          </button>
        </div>

        <nav className="st-sidebar-nav">
          {navGroups.map((group) => (
            <div key={group.label}>
              <div className="st-nav-group-label">{group.label}</div>
              <div className="st-nav-list">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={Boolean(item.end)}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) => `st-nav-link${isActive ? ' is-active' : ''}`}
                  >
                    <span className="st-nav-link-main">
                      <span className="st-nav-link-icon">{item.icon}</span>
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== null && item.badge !== undefined && (
                      <span className="st-nav-badge">{item.badge}</span>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="st-sidebar-footer">
          <div className="st-sidebar-user-card">
            <span className="st-avatar-badge" aria-hidden="true">
              {getInitials(user?.fullName)}
            </span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                className="st-sidebar-user-name"
                style={{
                  fontSize: '13px',
                  fontWeight: 700,
                  color: 'var(--st-text-strong)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {user?.fullName || 'Candidate'}
              </div>
              <div
                className="st-sidebar-user-role"
                style={{
                  fontSize: '10.5px',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: 'var(--st-accent-text)',
                  marginTop: '2px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {stageBadge || 'Candidate Portal'}
              </div>
            </div>
          </div>

          <Link to="/" className="st-nav-link" onClick={() => setSidebarOpen(false)}>
            <span className="st-nav-link-main">
              <span className="st-nav-link-icon">
                <ArrowLeft size={15} />
              </span>
              <span>Public Website</span>
            </span>
          </Link>
        </div>
      </aside>

      <div className="st-main-shell">
        <header className="st-topbar">
          <div className="st-topbar-left">
            <button
              type="button"
              className="st-mobile-menu-btn"
              aria-label="Toggle dashboard navigation"
              aria-expanded={sidebarOpen}
              onClick={() => setSidebarOpen((v) => !v)}
            >
              <Menu size={18} />
            </button>
            <div>
              <div className="st-topbar-breadcrumb">
                SkillsPath / {breadcrumb}
              </div>
              <h1 className="st-topbar-title">
                {heading}
              </h1>
            </div>
          </div>

          <div className="st-topbar-right">
            <ThemeToggle theme={theme} onChange={setTheme} />

            <Link
              to="/courses"
              className="st-btn-outline st-topbar-explore"
              style={{ padding: '7px 13px', fontSize: '13px' }}
            >
              <Compass size={15} />
              <span>Explore Programmes</span>
            </Link>

            <Link
              to="/student/notifications"
              className="st-icon-btn"
              aria-label={`Notifications (${unreadCount} unread)`}
              title="Notifications"
            >
              <Bell size={17} />
              {unreadCount > 0 && (
                <span className="st-notif-count">
                  {unreadCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              className="st-icon-btn st-account-btn"
              aria-label="Account menu"
              aria-expanded={profileOpen}
              onClick={() => setProfileOpen((v) => !v)}
            >
              <span className="st-avatar-badge" style={{ width: '26px', height: '26px', fontSize: '11px' }}>
                {getInitials(user?.fullName)}
              </span>
              <span className="st-account-btn-name" style={{ fontSize: '13px', fontWeight: 600, color: 'var(--st-text-strong)' }}>
                {user?.fullName?.split(' ')[0] || 'Account'}
              </span>
            </button>

            {profileOpen && (
              <div role="menu" className="st-account-menu">
                <div className="st-account-menu-head">
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--st-text-strong)' }}>{user?.fullName}</div>
                  <div style={{ fontSize: '11.5px', color: 'var(--st-muted)', marginTop: '2px' }}>{user?.email}</div>
                </div>
                <Link
                  to="/student/profile"
                  className="st-btn-outline"
                  style={{ border: 'none', justifyContent: 'flex-start', background: 'transparent' }}
                  onClick={() => setProfileOpen(false)}
                >
                  <User size={15} />
                  <span>My Profile</span>
                </Link>
                <Link
                  to="/student/settings"
                  className="st-btn-outline"
                  style={{ border: 'none', justifyContent: 'flex-start', background: 'transparent' }}
                  onClick={() => setProfileOpen(false)}
                >
                  <Settings size={15} />
                  <span>Account Settings</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="st-btn-outline"
                  style={{
                    border: 'none',
                    justifyContent: 'flex-start',
                    background: 'transparent',
                    color: 'var(--st-coral)',
                  }}
                >
                  <LogOut size={15} />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="st-content">{children}</main>
      </div>
    </div>
  );
}
