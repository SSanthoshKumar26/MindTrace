import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  TrendingUp,
  FileBarChart2,
  Settings,
  Sun,
  Moon,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  UsersRound,
  BookOpenCheck,
  CalendarDays,
  ShieldCheck,
  FileClock,
  Bell,
  UserRound,
  CreditCard,
  RotateCcw,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { RoleIdentityMenu } from '@/components/common/RoleIdentityMenu';
import { PageTransition } from '@/components/common/MotionKit';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/utils/helpers';
import { parentApi } from '@/services/roleApi';

const PARENT_NAV = [
  { label: 'Dashboard', path: '/parent/dashboard', icon: LayoutDashboard },
  { label: 'My Children', path: '/parent/children', icon: UsersRound },
  { label: 'Academic Progress', path: '/parent/student-progress', icon: TrendingUp },
  { label: 'Chapter Mastery', path: '/parent/mastery', icon: BookOpenCheck },
  { label: 'Exam Calendar', path: '/parent/exams', icon: CalendarDays },
  { label: 'Exam Readiness', path: '/parent/readiness', icon: ShieldCheck },
  { label: 'Mistake Reports', path: '/parent/mistakes', icon: FileClock },
  { label: 'Weekly Reports', path: '/parent/reports', icon: FileBarChart2 },
  { label: 'Revision Progress', path: '/parent/revision-progress', icon: RotateCcw },
  { label: 'Guardian Consent', path: '/parent/consent', icon: ShieldCheck },
  { label: 'Notifications', path: '/parent/notifications', icon: Bell },
  { label: 'Profile', path: '/parent/profile', icon: UserRound },
  { label: 'Settings', path: '/parent/settings', icon: Settings },
  { label: 'Subscription', path: '/parent/subscription', icon: CreditCard },
];

export function ParentLayout() {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { pathname } = useLocation();
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const authUser = useAppStore((s) => s.authUser);
  const consentQuery = useQuery({
    queryKey: ['parent-consents'],
    queryFn: parentApi.consents,
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });
  const latestByStudent = new Map();
  for (const consent of consentQuery.data || []) {
    const studentId = consent.studentId?._id;
    if (studentId && !latestByStudent.has(studentId)) latestByStudent.set(studentId, consent);
  }
  const revokedStudents = [...latestByStudent.values()].filter((consent) => !consent.granted || consent.revokedAt);

  return (
    <div className="workspace-role-shell min-h-screen bg-void text-ink flex" data-workspace-role="parent">
      <motion.aside animate={{ width: collapsed ? 76 : 256 }} transition={{ width: { type: 'spring', stiffness: 190, damping: 28, mass: 0.9 } }} className="workspace-sidebar hidden lg:flex shrink-0 flex-col overflow-hidden border-r border-line/70 bg-elevated/45 sticky top-0 h-screen">
        <div className="h-16 shrink-0 px-4 flex items-center justify-between overflow-hidden">
          <Link to="/" className="shrink-0">{collapsed ? <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-charcoal font-serif text-base italic text-ivory-100">M</span> : <BrandLogo variant="dark" size="sm" />}</Link>
          <AnimatePresence initial={false}>
            {!collapsed && <motion.span initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} className="rounded-full bg-signal/12 px-2.5 py-0.5 text-[10.5px] font-semibold text-signal">Parent</motion.span>}
          </AnimatePresence>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          <AnimatePresence initial={false}>
            {!collapsed && <motion.div initial={{ opacity: 0, x: -5, height: 0 }} animate={{ opacity: 1, x: 0, height: 'auto' }} exit={{ opacity: 0, x: -5, height: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden px-3 pb-1.5 text-[11px] font-semibold text-ink-muted">Guardian Portal</motion.div>}
          </AnimatePresence>
          {PARENT_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.path;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={cn(
                  'workspace-nav-link relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium',
                  collapsed && 'justify-center px-0',
                  isActive ? 'text-ink font-semibold' : 'text-ink-secondary hover:text-ink hover:bg-surface/60'
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="parent-nav-active"
                    transition={{ type: 'spring', stiffness: 300, damping: 32, mass: 0.8 }}
                    className="absolute inset-0 rounded-xl border border-line bg-surface shadow-paper"
                  />
                )}
                <Icon className={cn('relative z-10 h-4 w-4 shrink-0 transition-colors duration-300', isActive ? 'text-signal' : 'text-ink-muted')} />
                <AnimatePresence initial={false}>
                  {!collapsed && <motion.span initial={{ opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -5 }} transition={{ duration: 0.18 }} className="relative z-10 min-w-0 flex-1 truncate">{item.label}</motion.span>}
                </AnimatePresence>
              </NavLink>
            );
          })}
        </nav>
      </motion.aside>

      <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="lg:hidden fixed inset-0 z-50 flex">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-charcoal/30 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }} className="workspace-sidebar relative z-10 flex h-full w-64 flex-col gap-3 bg-void p-4 shadow-float">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <BrandLogo variant="dark" size="sm" />
              <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-elevated"><X className="w-4 h-4" /></button>
            </div>
            {PARENT_NAV.map((i) => (
              <NavLink key={i.path} to={i.path} onClick={() => setOpen(false)} className={({ isActive }) => cn('workspace-nav-link rounded-xl px-3 py-2.5 text-sm', isActive ? 'bg-surface font-semibold text-ink' : 'text-ink-secondary hover:bg-surface')}>
                {i.label}
              </NavLink>
            ))}
          </motion.aside>
        </motion.div>
      )}
      </AnimatePresence>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="workspace-topbar sticky top-0 z-30 h-16 bg-void border-b border-line/60 px-4 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button className="lg:hidden p-2 rounded-lg hover:bg-elevated" onClick={() => setOpen(true)}><Menu className="w-4 h-4" /></button>
            <button type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? 'Expand parent navigation' : 'Collapse parent navigation'} className="hidden lg:inline-flex rounded-lg p-2 text-ink-muted transition-colors hover:bg-elevated hover:text-ink">{collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}</button>
            <span className="text-[13px] text-ink-secondary">
              Guardian portal · <strong className="text-ink">{authUser?.name || 'Parent'}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2"><button onClick={toggleTheme} aria-label="Toggle theme" className="p-2 rounded-lg text-ink-secondary hover:text-ink hover:bg-elevated">
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button><RoleIdentityMenu profilePath="/parent/profile" /></div>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto min-w-0">
          {revokedStudents.length > 0 && <section role="status" className="mb-5 rounded-2xl border border-status-warning/35 bg-status-warning/5 px-4 py-3 text-sm text-ink-secondary">
            <div className="font-semibold text-ink">Student access updated</div>
            <p className="mt-1">{revokedStudents.map((consent) => consent.studentId?.name || 'A linked student').join(', ')} revoked or declined parent access. Their progress is no longer available.</p>
            <Link to="/parent/consent" className="mt-2 inline-block text-xs font-semibold text-signal hover:text-signal-muted">View consent status</Link>
          </section>}
          <PageTransition routeKey={pathname}>
            <Outlet />
          </PageTransition>
        </main>
      </div>
    </div>
  );
}
