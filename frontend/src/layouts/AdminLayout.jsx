import { Suspense, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  HeartHandshake,
  BookMarked,
  Cpu,
  Settings,
  Bell,
  UserRound,
  BarChart3,
  CircleHelp,
  FileText,
  CalendarDays,
  CreditCard,
  Sun,
  Moon,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { RoleIdentityMenu } from '@/components/common/RoleIdentityMenu';
import { MindTraceLoader } from '@/components/common/MotionKit';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/utils/helpers';

const ADMIN_NAV = [
  {
    group: 'Administration',
    items: [
      { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
      { label: 'User Management', path: '/admin/users', icon: Users },
      { label: 'Student Management', path: '/admin/students', icon: GraduationCap },
      { label: 'Parent Management', path: '/admin/parents', icon: HeartHandshake },
      { label: 'Class Management', path: '/admin/classes', icon: GraduationCap },
      { label: 'Board Management', path: '/admin/boards', icon: BookMarked },
      { label: 'Subject Management', path: '/admin/subjects', icon: FileText },
      { label: 'Chapter Management', path: '/admin/chapters', icon: CircleHelp },
      { label: 'Syllabus Management', path: '/admin/syllabus', icon: BookMarked },
      { label: 'Question Bank', path: '/admin/questions', icon: CircleHelp },
      { label: 'Marking Rubrics', path: '/admin/marking-rubrics', icon: FileText },
      { label: 'Exam Management', path: '/admin/exams', icon: CalendarDays },
      { label: 'AI Usage & Limits', path: '/admin/ai-monitoring', icon: Cpu },
      { label: 'Subscription Management', path: '/admin/subscriptions', icon: CreditCard },
      { label: 'Platform Analytics', path: '/admin/analytics', icon: BarChart3 },
      { label: 'Notifications', path: '/admin/notifications', icon: Bell },
      { label: 'Settings', path: '/admin/settings', icon: Settings },
      { label: 'Profile', path: '/admin/profile', icon: UserRound },
    ],
  },
];

export function AdminLayout() {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { pathname } = useLocation();
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);

  const navBody = (onClick, isCollapsed = false) => (
    <nav className="flex-1 overflow-y-auto py-2 px-3 space-y-5">
      {ADMIN_NAV.map((sec) => (
        <div key={sec.group}>
          <AnimatePresence initial={false}>
            {!isCollapsed && <motion.div initial={{ opacity: 0, x: -5, height: 0 }} animate={{ opacity: 1, x: 0, height: 'auto' }} exit={{ opacity: 0, x: -5, height: 0 }} transition={{ duration: 0.2 }} className="mb-1.5 overflow-hidden px-3 text-[11px] font-semibold text-ink-muted">{sec.group}</motion.div>}
          </AnimatePresence>
          <div className="space-y-0.5">
            {sec.items.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClick}
                  className={cn(
                    'workspace-nav-link relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium',
                    isCollapsed && 'justify-center px-0',
                    isActive ? 'text-ink font-semibold' : 'text-ink-secondary hover:text-ink hover:bg-surface/60'
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="admin-nav-active"
                      transition={{ type: 'spring', stiffness: 300, damping: 32, mass: 0.8 }}
                      className="absolute inset-0 rounded-xl border border-line bg-surface shadow-paper"
                    />
                  )}
                  <Icon className={cn('relative z-10 w-4 h-4 shrink-0', isActive ? 'text-cyan-intel' : 'text-ink-muted')} />
                  <AnimatePresence initial={false}>
                    {!isCollapsed && <motion.span initial={{ opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -5 }} transition={{ duration: 0.18 }} className="relative z-10 min-w-0 flex-1 truncate">{item.label}</motion.span>}
                  </AnimatePresence>
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="workspace-role-shell min-h-screen bg-void text-ink flex" data-workspace-role="admin">
      <motion.aside animate={{ width: collapsed ? 76 : 256 }} transition={{ width: { type: 'spring', stiffness: 190, damping: 28, mass: 0.9 } }} className="workspace-sidebar hidden lg:flex shrink-0 flex-col overflow-hidden border-r border-line/70 bg-elevated/45 sticky top-0 h-screen">
        <div className="h-16 shrink-0 px-4 flex items-center justify-between overflow-hidden">
          <Link to="/" className="shrink-0">{collapsed ? <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-charcoal font-serif text-base italic text-ivory-100">M</span> : <BrandLogo variant="dark" size="sm" />}</Link>
          <AnimatePresence initial={false}>
            {!collapsed && <motion.span initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} className="rounded-full bg-cyan-intel/10 px-2.5 py-0.5 text-[10.5px] font-semibold text-cyan-intel">Admin</motion.span>}
          </AnimatePresence>
        </div>
        {navBody(undefined, collapsed)}
      </motion.aside>

      <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="lg:hidden fixed inset-0 z-50 flex">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-charcoal/30 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }} className="workspace-sidebar relative z-10 flex h-full w-64 flex-col bg-void shadow-float">
            <div className="h-16 px-4 border-b border-line flex items-center justify-between">
              <BrandLogo variant="dark" size="sm" />
              <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-elevated"><X className="w-4 h-4" /></button>
            </div>
            {navBody(() => setOpen(false), false)}
          </motion.aside>
        </motion.div>
      )}
      </AnimatePresence>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="workspace-topbar sticky top-0 z-30 h-16 bg-void border-b border-line/60 px-4 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button className="lg:hidden p-2 rounded-lg hover:bg-elevated" onClick={() => setOpen(true)}><Menu className="w-4 h-4" /></button>
            <button type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? 'Expand admin navigation' : 'Collapse admin navigation'} className="hidden lg:inline-flex rounded-lg p-2 text-ink-muted transition-colors hover:bg-elevated hover:text-ink">{collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}</button>
            <span className="text-[13px] font-medium text-ink-secondary">
              Platform Administration <strong className="text-ink">· Admin</strong>
            </span>
          </div>
          <div className="flex items-center gap-2"><button onClick={toggleTheme} aria-label="Toggle theme" className="p-2 rounded-lg text-ink-secondary hover:text-ink hover:bg-elevated">
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button><RoleIdentityMenu profilePath="/admin/profile" /></div>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto min-w-0">
          <Suspense fallback={<MindTraceLoader fullScreen={false} />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
