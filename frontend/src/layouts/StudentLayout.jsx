import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Camera,
  BookOpen,
  RotateCcw,
  History,
  Grid3X3,
  Dna,
  Network,
  TrendingUp,
  Calendar,
  ListChecks,
  LifeBuoy,
  BarChart3,
  Bell,
  User,
  Settings,
  CreditCard,
  Search,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Keyboard,
  ChevronDown,
  MoreHorizontal,
  ShieldCheck,
  Bot,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { SignOutButton } from '@/components/common/SignOutButton';
import { PageTransition } from '@/components/common/MotionKit';
import { useAppStore } from '@/store/useAppStore';
import { studentApi } from '@/services/roleApi';
import { useGlobalShortcuts } from '@/hooks/useGlobalShortcuts';
import { cn } from '@/utils/helpers';

const STUDENT_NAV = [
  {
    group: 'Workspace',
    items: [
      { label: 'Overview', path: '/app/dashboard', icon: LayoutDashboard },
      { label: 'Capture Studio', path: '/app/mistakes/capture', icon: Camera, accent: true },
      { label: 'Mistake Notebook', path: '/app/mistakes', icon: BookOpen },
      { label: "Today's Fix", path: '/app/revision/today', icon: RotateCcw },
    ],
  },
  {
    group: 'Study',
    items: [
      { label: 'Chapter Mastery', path: '/app/mastery', icon: Grid3X3 },
      { label: 'Exam Calendar', path: '/app/exams', icon: Calendar },
      { label: 'Study Planner', path: '/app/study-planner', icon: ListChecks },
      { label: 'Study Coach', path: '/app/study-coach', icon: Bot },
    ],
  },
];

const MORE_NAV = [
  { label: 'Revision History', path: '/app/revision/history', icon: History },
  { label: 'Mistake DNA', path: '/app/intelligence/mistake-dna', icon: Dna },
  { label: 'Knowledge Graph', path: '/app/intelligence/knowledge-graph', icon: Network },
  { label: 'Readiness', path: '/app/intelligence/readiness', icon: TrendingUp },
  { label: '7-Day Rescue', path: '/app/study-planner/rescue', icon: LifeBuoy },
  { label: 'Analytics', path: '/app/analytics', icon: BarChart3 },
  { label: 'Notifications', path: '/app/notifications', icon: Bell, badgeKey: 'unread' },
  { label: 'Guardian Consent', path: '/app/consent', icon: ShieldCheck },
  { label: 'Profile', path: '/app/profile', icon: User },
  { label: 'Settings', path: '/app/settings', icon: Settings },
  { label: 'Subscription', path: '/app/subscription', icon: CreditCard },
];

function SidebarContent({ collapsed, onNavigate, unreadCount, dueCount }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const theme = useAppStore((s) => s.theme);
  const { pathname } = useLocation();
  const moreIsActive = MORE_NAV.some((item) => pathname === item.path || pathname.startsWith(item.path + '/'));
  const showMore = moreOpen || moreIsActive;

  return (
    <div className="h-full flex flex-col bg-elevated/45 border-r border-line/70">
      <div className="h-16 px-4 flex items-center justify-between shrink-0">
        <Link to="/" className="overflow-hidden focus:outline-none">
          {collapsed ? (
            <span className="w-8 h-8 rounded-xl bg-charcoal text-ivory-100 flex items-center justify-center font-serif italic text-base font-medium mx-auto">
              M
            </span>
          ) : (
            <BrandLogo variant={theme === 'dark' ? 'dark' : 'light'} size="sm" showTag />
          )}
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto py-2 px-3 space-y-5" aria-label="Student navigation">
        {STUDENT_NAV.map((section) => (
          <div key={section.group}>
            <AnimatePresence initial={false}>
              {!collapsed && (
                <motion.div
                  key={`${section.group}-label`}
                  initial={{ opacity: 0, x: -5, height: 0 }}
                  animate={{ opacity: 1, x: 0, height: 'auto' }}
                  exit={{ opacity: 0, x: -5, height: 0 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden text-[11px] font-semibold text-ink-muted/90 px-3 mb-1.5"
                >
                  {section.group}
                </motion.div>
              )}
            </AnimatePresence>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const badge =
                  item.badgeKey === 'unread' ? unreadCount : item.path === '/app/revision/today' ? dueCount : 0;
                const exact = item.path === '/app/mistakes' || item.path === '/app/study-planner';
                const isActive = exact ? pathname === item.path : pathname === item.path || pathname.startsWith(item.path + '/');

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={exact}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      'workspace-nav-link relative flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium',
                      collapsed && 'justify-center px-0',
                      isActive ? 'text-ink font-semibold' : 'text-ink-secondary hover:text-ink hover:bg-surface/60'
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="student-nav-active"
                        transition={{ type: 'spring', stiffness: 300, damping: 32, mass: 0.8 }}
                        className="absolute inset-0 bg-surface rounded-xl shadow-[0_4px_18px_rgba(0,0,0,0.14)] border border-line"
                      />
                    )}
                    <Icon
                      className={cn(
                        'relative z-10 w-[16px] h-[16px] shrink-0 transition-colors',
                        isActive ? 'text-signal' : item.accent ? 'text-signal/80' : 'text-ink-muted'
                      )}
                    />
                    <AnimatePresence initial={false}>
                      {!collapsed && <motion.span key={`${item.path}-label`} initial={{ opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -5 }} transition={{ duration: 0.18 }} className="relative z-10 min-w-0 flex-1 truncate">{item.label}</motion.span>}
                    </AnimatePresence>
                    <AnimatePresence initial={false}>
                      {!collapsed && badge > 0 && <motion.span initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ duration: 0.18 }} className={cn('relative z-10 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums', isActive ? 'bg-signal/12 text-signal' : 'bg-elevated text-ink-muted')}>{badge}</motion.span>}
                    </AnimatePresence>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}

        <div>
          <button type="button" aria-expanded={showMore} onClick={() => setMoreOpen((open) => !open)} title={collapsed ? 'More navigation' : undefined} className={cn('workspace-nav-link relative flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-ink-secondary hover:bg-surface/60 hover:text-ink', collapsed && 'justify-center px-0', moreIsActive && 'text-signal')}>
            <MoreHorizontal className="relative z-10 h-4 w-4 shrink-0 text-ink-muted" />
            {!collapsed && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="relative z-10 flex-1 text-left">More</motion.span>}
            {!collapsed && <ChevronDown className={cn('relative z-10 h-3.5 w-3.5 text-ink-muted transition-transform duration-300', showMore && 'rotate-180')} />}
          </button>
          <AnimatePresence initial={false}>
            {showMore && <motion.div initial={{ opacity: 0, height: 0, y: -4 }} animate={{ opacity: 1, height: 'auto', y: 0 }} exit={{ opacity: 0, height: 0, y: -4 }} transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }} className="mt-1 space-y-0.5 overflow-hidden">
              {MORE_NAV.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.path || pathname.startsWith(item.path + '/');
                const badge = item.badgeKey === 'unread' ? unreadCount : 0;
                return <NavLink key={item.path} to={item.path} onClick={onNavigate} title={collapsed ? item.label : undefined} className={cn('workspace-nav-link relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium', collapsed && 'justify-center px-0', active ? 'text-ink font-semibold' : 'text-ink-secondary hover:bg-surface/60 hover:text-ink')}>
                  {active && <motion.span layoutId="student-nav-active" transition={{ type: 'spring', stiffness: 300, damping: 32, mass: 0.8 }} className="absolute inset-0 rounded-xl border border-line bg-surface shadow-[0_4px_18px_rgba(0,0,0,0.14)]" />}
                  <Icon className={cn('relative z-10 h-4 w-4 shrink-0', active ? 'text-signal' : 'text-ink-muted')} />
                  {!collapsed && <motion.span initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -4 }} transition={{ duration: 0.16 }} className="relative z-10 min-w-0 flex-1 truncate">{item.label}</motion.span>}
                  {!collapsed && badge > 0 && <span className="relative z-10 rounded-full bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">{badge}</span>}
                </NavLink>;
              })}
            </motion.div>}
          </AnimatePresence>
        </div>
      </nav>

    </div>
  );
}

export function StudentLayout() {
  useGlobalShortcuts();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  const collapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const setCommandOpen = useAppStore((s) => s.setCommandOpen);
  const setShortcutsOpen = useAppStore((s) => s.setShortcutsOpen);
  const student = useAppStore((s) => s.student);
  const authUser = useAppStore((s) => s.authUser);
  const mistakes = useAppStore((s) => s.mistakes);

  const notificationsQuery = useQuery({ queryKey: ['student-notifications'], queryFn: studentApi.notifications, enabled: authUser?.role === 'student', refetchInterval: 30000 });
  const unreadCount = notificationsQuery.data?.unread || 0;
  const dueCount = mistakes.filter((m) => m.status !== 'RESOLVED').length;

  useEffect(() => {
    const onClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  return (
    <div className="workspace-role-shell min-h-screen bg-void text-ink flex" data-workspace-role="student">
      {/* Persistent Desktop Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 76 : 256 }}
        transition={{ width: { type: 'spring', stiffness: 190, damping: 28, mass: 0.9 } }}
        className="workspace-sidebar hidden lg:block shrink-0 sticky top-0 h-screen overflow-hidden"
      >
        <SidebarContent collapsed={collapsed} unreadCount={unreadCount} dueCount={dueCount} />
      </motion.aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-charcoal/30 backdrop-blur-[2px]"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-64 h-full z-10 bg-void shadow-float"
            >
              <SidebarContent
                collapsed={false}
                unreadCount={unreadCount}
                dueCount={dueCount}
                onNavigate={() => setMobileOpen(false)}
              />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close sidebar"
                className="absolute top-4 right-3 p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Serene, Minimal, Uncluttered Topbar */}
        <header className="workspace-topbar sticky top-0 z-30 h-16 bg-void/85 backdrop-blur-md border-b border-line/60 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              className="lg:hidden p-2 rounded-lg text-ink-secondary hover:bg-elevated"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              className="hidden lg:inline-flex p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-elevated/80 transition-colors"
              onClick={toggleSidebar}
              aria-label="Toggle sidebar"
            >
              {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="hidden sm:flex items-center gap-2.5 bg-surface/90 hover:bg-surface border border-line/70 rounded-xl px-3.5 py-2 text-[13px] text-ink-muted w-64 md:w-80 shadow-[0_1px_2px_rgba(17,24,20,0.03)] transition-all hover:border-line-strong"
            >
              <Search className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              <span className="flex-1 text-left truncate">Search chapters, mistakes…</span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-elevated text-ink-muted">
                ⌘K
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/app/mistakes/capture')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-signal text-white text-[12.5px] font-semibold hover:bg-signal-muted shadow-soft transition-all active:scale-[0.98]"
            >
              <Camera className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Capture</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'Paper Light' : 'Warm Graphite'} theme`}
              aria-label="Toggle theme"
              className="p-2 rounded-lg text-ink-secondary hover:text-ink hover:bg-elevated/80 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => navigate('/app/notifications')}
              aria-label="Notifications"
              className="relative p-2 rounded-lg text-ink-secondary hover:text-ink hover:bg-elevated/80 transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="w-2 h-2 bg-signal rounded-full ring-2 ring-void absolute top-1.5 right-1.5" />
              )}
            </button>

            {/* Profile Popover Menu (tucks shortcuts & preview note gracefully) */}
            <div ref={menuRef} className="relative ml-1">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full hover:bg-elevated/80 transition-colors"
              >
                <span className="w-8 h-8 rounded-full bg-charcoal text-ivory-100 flex items-center justify-center text-[11px] font-bold">
                  {student.avatarInitials}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-ink-muted hidden sm:block" />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 top-full mt-2 w-60 bg-surface border border-line rounded-2xl shadow-float p-2 z-50"
                  >
                    <div className="px-3 py-2 border-b border-line/70 mb-1">
                      <div className="text-[13px] font-semibold text-ink truncate">{authUser?.name || student.name}</div>
                      <div className="text-[11px] text-ink-muted truncate">{authUser ? authUser.email : 'Sample student profile'}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setMenuOpen(false); navigate('/app/profile'); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12.5px] text-ink-secondary hover:text-ink hover:bg-elevated"
                    >
                      <User className="w-3.5 h-3.5" /> Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => { setMenuOpen(false); navigate('/app/settings'); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12.5px] text-ink-secondary hover:text-ink hover:bg-elevated"
                    >
                      <Settings className="w-3.5 h-3.5" /> Settings &amp; Privacy
                    </button>
                    <button
                      type="button"
                      onClick={() => { setMenuOpen(false); setShortcutsOpen(true); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12.5px] text-ink-secondary hover:text-ink hover:bg-elevated"
                    >
                      <Keyboard className="w-3.5 h-3.5" /> Keyboard Shortcuts
                    </button>
                    <div className="border-t border-line/70 mt-1 pt-1">
                      <SignOutButton compact />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Smooth Transitioning Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto min-w-0">
            <PageTransition routeKey={location.pathname}>
            <Outlet />
          </PageTransition>
        </main>
      </div>
    </div>
  );
}
