import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  LayoutDashboard,
  BookOpen,
  FileImage,
  RotateCcw,
  Network,
  Calendar,
  TrendingUp,
  Sun,
  Moon,
  Shield,
  Users,
  Settings,
  Compass,
  ArrowRight,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

const NAV_COMMANDS = [
  { group: 'Student Console', label: 'Academic Overview', path: '/app/dashboard', icon: LayoutDashboard },
  { group: 'Student Console', label: 'Mistake Capture Studio', path: '/app/mistakes/capture', icon: FileImage },
  { group: 'Student Console', label: 'Mistake Notebook', path: '/app/mistakes', icon: BookOpen },
  { group: 'Student Console', label: "Today's Fix Revision Queue", path: '/app/revision/today', icon: RotateCcw },
  { group: 'Student Console', label: 'Chapter Mastery Heatmap', path: '/app/mastery', icon: TrendingUp },
  { group: 'Student Console', label: 'Mistake DNA Patterns', path: '/app/intelligence/mistake-dna', icon: Compass },
  { group: 'Student Console', label: 'Concept Knowledge Graph', path: '/app/intelligence/knowledge-graph', icon: Network },
  { group: 'Student Console', label: 'Readiness Forecast', path: '/app/intelligence/readiness', icon: TrendingUp },
  { group: 'Student Console', label: 'Exam Calendar', path: '/app/exams', icon: Calendar },
  { group: 'Student Console', label: 'Adaptive Study Planner', path: '/app/study-planner', icon: Calendar },
  { group: 'Student Console', label: 'Seven-Day Rescue Plan', path: '/app/study-planner/rescue', icon: RotateCcw },
  { group: 'Student Console', label: 'Performance Analytics', path: '/app/analytics', icon: TrendingUp },
  { group: 'Student Console', label: 'Settings & Privacy', path: '/app/settings', icon: Settings },
  { group: 'Workspaces', label: 'Parent Progress Portal', path: '/parent/dashboard', icon: Users },
  { group: 'Workspaces', label: 'Admin Operations Console', path: '/admin/dashboard', icon: Shield },
  { group: 'Public Site', label: 'Homepage', path: '/', icon: Compass },
  { group: 'Public Site', label: 'Platform Overview', path: '/platform', icon: Compass },
];

export function CommandPalette() {
  const open = useAppStore((s) => s.commandOpen);
  const setOpen = useAppStore((s) => s.setCommandOpen);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const setShortcutsOpen = useAppStore((s) => s.setShortcutsOpen);
  const mistakes = useAppStore((s) => s.mistakes);
  const chapters = useAppStore((s) => s.chapters);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!useAppStore.getState().commandOpen);
      }
      if (e.key === '?' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        setShortcutsOpen(true);
      }
      if (e.key === 'Escape' && useAppStore.getState().commandOpen) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen, setShortcutsOpen]);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const items = [...NAV_COMMANDS];
    items.push({
      group: 'Quick Actions',
      label: `Switch to ${theme === 'dark' ? 'Editorial Ivory (Light)' : 'Console Navy (Dark)'} theme`,
      action: () => toggleTheme(),
      icon: theme === 'dark' ? Sun : Moon,
    });
    if (q) {
      mistakes.slice(0, 12).forEach((m) => {
        items.push({
          group: 'Mistake Records',
          label: `${m.code} · ${m.topic}`,
          sub: m.question.slice(0, 68),
          path: `/app/mistakes/${m.id}`,
          icon: BookOpen,
        });
      });
      chapters.forEach((ch) => {
        items.push({
          group: 'Chapters',
          label: `${ch.id} · ${ch.name}`,
          sub: `Mastery ${ch.mastery}%`,
          path: `/app/mastery/${ch.id}`,
          icon: Network,
        });
      });
      return items.filter(
        (i) =>
          i.label.toLowerCase().includes(q) ||
          i.group.toLowerCase().includes(q) ||
          (i.sub || '').toLowerCase().includes(q)
      );
    }
    return items.slice(0, 10);
  }, [query, mistakes, chapters, theme, toggleTheme]);

  const grouped = useMemo(() => {
    return results.reduce((acc, item) => {
      if (!acc[item.group]) acc[item.group] = [];
      acc[item.group].push(item);
      return acc;
    }, {});
  }, [results]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center pt-[12vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-navy-950/75 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.99 }}
            transition={{ duration: 0.16 }}
            className="relative w-full max-w-xl bg-surface border border-line-strong shadow-console tick-frame overflow-hidden"
            role="dialog"
            aria-label="Command palette"
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-line bg-elevated/50">
              <Search className="w-4 h-4 text-signal shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to module, mistake ID, chapter code, or action..."
                className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
              />
              <kbd className="font-mono text-[10px] px-1.5 py-0.5 border border-line bg-surface text-ink-muted">
                ESC
              </kbd>
            </div>
            <div className="max-h-[55vh] overflow-y-auto p-2">
              {Object.keys(grouped).length === 0 ? (
                <div className="py-10 text-center font-mono text-xs text-ink-muted">
                  No matching commands for “{query}”.
                </div>
              ) : (
                Object.entries(grouped).map(([group, list]) => (
                  <div key={group} className="mb-2 last:mb-0">
                    <div className="label-tech text-ink-muted px-2.5 py-1.5">{group}</div>
                    {list.map((item, idx) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={`${item.label}-${idx}`}
                          type="button"
                          onClick={() => {
                            if (item.action) item.action();
                            else if (item.path) navigate(item.path);
                            setOpen(false);
                          }}
                          className="w-full flex items-center justify-between gap-3 px-2.5 py-2 text-left hover:bg-elevated transition-colors group"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon className="w-3.5 h-3.5 text-ink-muted group-hover:text-signal shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[13px] text-ink truncate">{item.label}</div>
                              {item.sub && <div className="font-mono text-[10px] text-ink-muted truncate">{item.sub}</div>}
                            </div>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-ink-muted opacity-0 group-hover:opacity-100 group-hover:text-signal shrink-0 transition-opacity" />
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
            <div className="px-4 py-2 border-t border-line bg-elevated/40 flex items-center justify-between font-mono text-[10px] text-ink-muted">
              <span>MindTrace Command Index</span>
              <span>Tip: Press ? for shortcuts</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
