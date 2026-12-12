import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth, DEMO_USERS } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api/client';
import { BrandMark } from './BrandMark';
import { CommandPalette } from './CommandPalette';
import {
  Compass,
  Users,
  LayoutDashboard,
  User as UserIcon,
  Sparkles,
  Briefcase,
  Building,
  Menu,
  X,
  LogOut,
  ChevronDown,
  Search,
  Bell,
  Check,
  LogIn,
} from 'lucide-react';

function getInitials(name) {
  if (!name) return 'CF';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getPageTitle(pathname, role) {
  if (pathname.startsWith('/opportunities/')) return 'Opportunity Details';
  if (pathname.startsWith('/opportunities')) return 'Opportunities';
  if (pathname.startsWith('/teams/')) return 'Team Workspace';
  if (pathname.startsWith('/teams')) return 'Teams';
  if (pathname.startsWith('/dashboard')) return 'Dashboard';
  if (pathname.startsWith('/recommendations')) return 'AI Fit & Feed';
  if (pathname.startsWith('/profile')) return 'Profile';
  if (pathname.startsWith('/organizer')) return 'Organizer Dashboard';
  if (pathname.startsWith('/staff')) {
    return role === 'ambassador' ? 'Campus Ambassador Portal' : 'Academic Coordinator Portal';
  }
  return 'CampusForge';
}

export const AppShell = ({ children }) => {
  const { user, role, logout, switchDemoAccount } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoMenuOpen, setDemoMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const demoRef = useRef(null);
  const notifRef = useRef(null);

  const isActive = (path) => {
    if (path === '/opportunities') {
      return location.pathname === '/' || location.pathname.startsWith('/opportunities');
    }
    return location.pathname.startsWith(path);
  };

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setDemoMenuOpen(false);
        setNotifOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Close popovers on outside click
  useEffect(() => {
    const onClickOutside = (e) => {
      if (demoRef.current && !demoRef.current.contains(e.target)) {
        setDemoMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  // Fetch persistent in-app notifications (application updates, payment verification, team invites, deadlines)
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    let cancelled = false;
    api
      .getNotifications()
      .then((data) => {
        if (cancelled || !data) return;
        setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
        setUnreadCount(typeof data.unread_count === 'number' ? data.unread_count : 0);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user?.id, location.pathname]);

  const handleMarkOneRead = async (notif) => {
    setNotifOpen(false);
    if (notif.is_read) return;
    setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n)));
    setUnreadCount((prev) => Math.max(0, prev - 1));
    try {
      await api.markNotificationRead(notif.id);
    } catch (_) {}
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
    try {
      await api.markAllNotificationsRead();
    } catch (_) {}
  };

  const handleDemoSwitch = async (demo) => {
    setDemoMenuOpen(false);
    setMobileMenuOpen(false);
    try {
      const switchedUser = await switchDemoAccount(demo.email);
      if (switchedUser) {
        showToast(`Switched to ${switchedUser.name} (${switchedUser.role})`);
        if (switchedUser.role === 'organizer') {
          navigate('/organizer');
        } else if (switchedUser.role === 'ambassador' || switchedUser.role === 'coordinator') {
          navigate('/staff');
        } else if (
          location.pathname.startsWith('/organizer') ||
          location.pathname.startsWith('/staff')
        ) {
          navigate('/dashboard');
        }
      }
    } catch (err) {
      showToast(`Demo switch failed: ${err.message}`, 'error');
    }
  };

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    showToast('Signed out of CampusForge', 'info');
    navigate('/login');
  };

  const navLinkClass = (active) =>
    `flex items-center justify-between px-2.5 py-2 rounded transition-colors duration-state-change ${
      active
        ? 'bg-light-primary-container text-light-on-primary-container'
        : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low'
    }`;

  const renderNavContent = (onItemClick) => (
    <div className="flex flex-col gap-5">
      <nav aria-label="Primary navigation" className="flex flex-col gap-1">
        <p className="px-2.5 pb-1 font-label text-label-md text-light-on-surface-variant">
          Discover
        </p>
        <Link
          to="/opportunities"
          onClick={onItemClick}
          className={navLinkClass(isActive('/opportunities'))}
        >
          <span className="flex items-center gap-2.5">
            <Compass className="w-[18px] h-[18px]" />
            <span className="font-label text-label-lg">Opportunities</span>
          </span>
        </Link>

        {role === 'student' && (
          <>
            <Link to="/teams" onClick={onItemClick} className={navLinkClass(isActive('/teams'))}>
              <span className="flex items-center gap-2.5">
                <Users className="w-[18px] h-[18px]" />
                <span className="font-label text-label-lg">Teams</span>
              </span>
            </Link>
            <Link
              to="/dashboard"
              onClick={onItemClick}
              className={navLinkClass(isActive('/dashboard'))}
            >
              <span className="flex items-center gap-2.5">
                <LayoutDashboard className="w-[18px] h-[18px]" />
                <span className="font-label text-label-lg">Dashboard</span>
              </span>
            </Link>
            <Link
              to="/recommendations"
              onClick={onItemClick}
              className={navLinkClass(isActive('/recommendations'))}
            >
              <span className="flex items-center gap-2.5">
                <Sparkles className="w-[18px] h-[18px]" />
                <span className="font-label text-label-lg">AI Fit &amp; Feed</span>
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-brand-indigo" aria-hidden="true" />
            </Link>
            <Link
              to="/profile"
              onClick={onItemClick}
              className={navLinkClass(isActive('/profile'))}
            >
              <span className="flex items-center gap-2.5">
                <UserIcon className="w-[18px] h-[18px]" />
                <span className="font-label text-label-lg">Profile</span>
              </span>
            </Link>
          </>
        )}
      </nav>

      {(role === 'organizer' || role === 'ambassador' || role === 'coordinator') && (
        <nav aria-label="Workspace portals" className="flex flex-col gap-1">
          <p className="px-2.5 pb-1 font-label text-label-md text-light-on-surface-variant">
            Portals
          </p>
          {role === 'organizer' && (
            <Link
              to="/organizer"
              onClick={onItemClick}
              className={navLinkClass(isActive('/organizer'))}
            >
              <span className="flex items-center gap-2.5">
                <Briefcase className="w-[18px] h-[18px]" />
                <span className="font-label text-label-lg">Organizer</span>
              </span>
            </Link>
          )}
          {(role === 'ambassador' || role === 'coordinator') && (
            <Link to="/staff" onClick={onItemClick} className={navLinkClass(isActive('/staff'))}>
              <span className="flex items-center gap-2.5">
                <Building className="w-[18px] h-[18px]" />
                <span className="font-label text-label-lg">
                  {role === 'ambassador' ? 'Ambassador Hub' : 'Coordinator'}
                </span>
              </span>
            </Link>
          )}
        </nav>
      )}
    </div>
  );

  const renderSidebarFooter = (onItemClick) => (
    <div className="p-4 border-t border-light-outline-variant flex flex-col gap-3">
      {user ? (
        <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded bg-light-surface-container-low border border-light-outline-variant">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0 font-label text-label-md">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0">
              <p className="font-label text-label-lg text-light-on-surface truncate">
                {user.name}
              </p>
              <p className="font-label text-label-md text-light-on-surface-variant truncate capitalize">
                {user.role}
                {user.department ? ` · ${user.department}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
            className="p-1.5 rounded text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <Link
            to="/login"
            onClick={onItemClick}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-on-primary-container font-label text-label-lg transition-colors"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign in</span>
          </Link>
          <Link
            to="/register"
            onClick={onItemClick}
            className="w-full inline-flex items-center justify-center px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low font-label text-label-lg transition-colors"
          >
            Create account
          </Link>
        </div>
      )}
    </div>
  );

  const pageTitle = getPageTitle(location.pathname, role);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-background text-light-on-background">
      {/* Persistent Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 flex-col justify-between bg-light-surface border-r border-light-outline-variant h-screen sticky top-0 self-start">
        <div className="p-4 flex flex-col gap-5 overflow-y-auto">
          <Link
            to="/opportunities"
            className="px-2 py-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-indigo"
          >
            <BrandMark
              subtitle={user?.college || 'Student Platform'}
              badge="MVP"
            />
          </Link>
          {renderNavContent(undefined)}
        </div>
        {renderSidebarFooter(undefined)}
      </aside>

      {/* Main Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Bar */}
        <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant bg-light-surface text-light-on-surface hover:bg-light-surface-container-low"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="lg:hidden font-title text-title-md text-light-on-surface">
                CampusForge
              </span>
              <span className="lg:hidden text-light-outline-variant" aria-hidden="true">
                /
              </span>
              <span className="font-label text-label-lg text-light-on-surface-variant truncate">
                {pageTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Quick Find (Cmd+K) Trigger */}
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface hover:border-light-outline transition-colors duration-state-change"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="font-label text-label-md">Quick find</span>
              <kbd className="font-mono text-mono-sm bg-light-surface border border-light-outline-variant px-1.5 py-0.5 rounded-sm">
                ⌘K
              </kbd>
            </button>

            {/* Demo Switcher Dropdown */}
            <div className="relative" ref={demoRef}>
              <button
                type="button"
                onClick={() => {
                  setDemoMenuOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                aria-expanded={demoMenuOpen}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-light-surface-container-low border border-light-outline-variant hover:border-light-outline transition-colors duration-state-change"
                title="Switch between seeded demo personas"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${user ? 'bg-success' : 'bg-warning'}`}
                  aria-hidden="true"
                />
                <span className="font-label text-label-md text-light-on-surface capitalize">
                  {user ? user.role : 'Demo switcher'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-light-on-surface-variant" />
              </button>

              {demoMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-light-surface border border-light-outline-variant rounded-md shadow-lg py-1.5 z-30 cf-enter">
                  <div className="px-3 py-1.5 border-b border-light-outline-variant flex items-center justify-between">
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      Switch demo persona
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant">
                      Demo@123
                    </span>
                  </div>
                  <div className="py-1 max-h-[28rem] overflow-y-auto">
                    {DEMO_USERS.map((demo) => {
                      const active = user?.email === demo.email;
                      return (
                        <button
                          key={demo.email}
                          type="button"
                          onClick={() => handleDemoSwitch(demo)}
                          className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 transition-colors duration-state-change ${
                            active
                              ? 'bg-light-primary-container text-light-on-primary-container'
                              : 'text-light-on-surface hover:bg-light-surface-container-low'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="font-label text-label-lg block truncate">
                              {demo.label}
                            </span>
                            <span className="font-mono text-mono-sm text-light-on-surface-variant block truncate">
                              {demo.email}
                            </span>
                          </div>
                          {active && <Check className="w-4 h-4 text-light-primary shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Notifications Popover */}
            {user && (
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((prev) => !prev);
                    setDemoMenuOpen(false);
                  }}
                  aria-label={`Notifications (${unreadCount} unread)`}
                  aria-expanded={notifOpen}
                  className="relative inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:text-light-primary hover:border-light-primary transition-colors duration-state-change"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span
                      className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-brand-indigo text-white font-mono text-[10px] leading-4 text-center"
                      aria-hidden="true"
                    >
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-light-surface border border-light-outline-variant rounded-md shadow-lg z-30 overflow-hidden cf-enter">
                    <div className="px-4 py-3 border-b border-light-outline-variant flex items-center justify-between">
                      <span className="font-title text-title-md text-light-on-surface">
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="font-label text-label-md text-light-primary hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="divide-y divide-light-outline-variant max-h-80 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="px-4 py-6 text-center font-body text-body-md text-light-on-surface-variant">
                          You&apos;re all caught up — no notifications yet.
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <Link
                            key={n.id}
                            to={n.link || '/dashboard'}
                            onClick={() => handleMarkOneRead(n)}
                            className={`block px-4 py-3 hover:bg-light-surface-container-low transition-colors duration-state-change ${
                              !n.is_read ? 'bg-light-primary-container/30' : ''
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              {!n.is_read && (
                                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-brand-indigo shrink-0" />
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="font-label text-label-lg text-light-on-surface truncate">
                                  {n.title}
                                </p>
                                <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5 line-clamp-2">
                                  {n.message}
                                </p>
                                <p className="font-mono text-[11px] text-light-on-surface-variant/80 mt-1">
                                  {new Date(n.created_at).toLocaleString()}
                                  {n.email_sent ? ' · Email sent' : ''}
                                </p>
                              </div>
                            </div>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quick Auth link when logged out */}
            {!user && (
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center px-3 py-1.5 rounded bg-light-primary text-light-on-primary hover:bg-light-on-primary-container font-label text-label-lg transition-colors duration-state-change"
              >
                Sign in
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1">{children}</main>

        {/* Subtle Architectural Footer */}
        <footer className="bg-light-surface border-t border-light-outline-variant py-4 px-4 sm:px-6 lg:px-8">
          <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 font-label text-label-md text-light-on-surface-variant">
            <span>CampusForge · Student Opportunity &amp; Collaboration Platform</span>
            <span className="font-mono text-mono-sm">
              Deterministic Rule-Based Matching &amp; Real-Time Edge Enforcement
            </span>
          </div>
        </footer>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-light-inverse-surface/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-light-surface h-full border-r border-light-outline-variant flex flex-col justify-between z-50">
            <div className="p-4 flex flex-col gap-5 overflow-y-auto">
              <div className="flex items-center justify-between gap-2 px-1">
                <BrandMark subtitle={user?.college || 'Student Platform'} />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {renderNavContent(() => setMobileMenuOpen(false))}
            </div>
            {renderSidebarFooter(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
};
