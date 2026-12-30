import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, AlertTriangle, CheckCircle2, Info, AlertCircle } from 'lucide-react';
import { cn } from '@/utils/helpers';
import { useAppStore } from '@/store/useAppStore';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  disabled = false,
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-sans font-semibold transition-all duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal disabled:opacity-45 disabled:pointer-events-none rounded-lg whitespace-nowrap select-none active:scale-[0.98]';
  const variants = {
    primary: 'bg-signal text-white hover:bg-signal-muted shadow-soft',
    dark: 'bg-charcoal text-ivory-100 hover:bg-[#303F33] shadow-soft',
    outline: 'bg-surface text-ink border border-line-strong hover:border-signal hover:text-signal shadow-[0_1px_2px_rgba(17,24,20,0.03)]',
    'outline-light': 'bg-white text-charcoal border border-charcoal/20 hover:border-charcoal/50',
    'outline-dark': 'bg-transparent text-ash border border-white/25 hover:border-white/60',
    ghost: 'bg-transparent text-ink-secondary hover:text-ink hover:bg-elevated',
    subtle: 'bg-elevated text-ink hover:bg-line/70',
    danger: 'bg-status-error/10 text-status-error hover:bg-status-error/20 border border-status-error/20',
  };
  const sizes = {
    xs: 'px-2.5 py-1.5 text-[11px] rounded-md',
    sm: 'px-3.5 py-2 text-[12.5px]',
    md: 'px-4.5 py-2.5 text-[13.5px]',
    lg: 'px-6 py-3 text-[14px] rounded-xl',
  };
  return (
    <button type={type} disabled={disabled} className={cn(base, variants[variant], sizes[size], className)} {...props}>
      {children}
    </button>
  );
}

export function Badge({ children, tone = 'neutral', className, dot = false }) {
  const tones = {
    neutral: 'bg-elevated text-ink-secondary',
    signal: 'bg-signal/10 text-signal-muted',
    cyan: 'bg-cyan-intel/10 text-cyan-intel',
    success: 'bg-status-success/12 text-status-success',
    warning: 'bg-status-warning/12 text-status-warning',
    error: 'bg-status-error/10 text-status-error',
    dark: 'bg-charcoal text-ash',
    ivory: 'bg-ivory-200 text-charcoal',
  };
  const dotColors = {
    neutral: 'bg-ink-muted',
    signal: 'bg-signal',
    cyan: 'bg-cyan-intel',
    success: 'bg-status-success',
    warning: 'bg-status-warning',
    error: 'bg-status-error',
    dark: 'bg-ash',
    ivory: 'bg-charcoal',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-sans text-[11px] font-semibold whitespace-nowrap',
        tones[tone] || tones.neutral,
        className
      )}
    >
      {dot && <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', dotColors[tone] || dotColors.neutral)} />}
      {children}
    </span>
  );
}

export function SectionLabel({ children, tone = 'dark', className }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        cn('section-eyebrow text-[12px] font-semibold', tone === 'light' ? 'text-charcoal/65' : 'text-ink-secondary'),
        className
      )}
    >
      <span>{children}</span>
    </motion.div>
  );
}

export function ConsolePanel({
  title,
  code,
  subtitle,
  action,
  children,
  className,
  bodyClassName,
  tick = false,
  noPadding = false,
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'workspace-panel bg-surface border border-line/80 rounded-2xl flex flex-col min-w-0 overflow-hidden transition-shadow duration-200',
        tick ? 'shadow-console border-line' : 'shadow-paper',
        className
      )}
    >
      {(title || code || action) && (
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-line/70">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              {code && (
                <span className="font-mono text-[10px] font-medium px-2 py-0.5 rounded-md bg-elevated text-ink-muted shrink-0">
                  {code}
                </span>
              )}
              {title && <h2 className="text-[14px] font-semibold text-ink tracking-[-0.015em] truncate">{title}</h2>}
            </div>
            {subtitle && <p className="text-[12px] text-ink-muted mt-0.5 truncate">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={cn(!noPadding && 'p-5', 'flex-1 min-w-0', bodyClassName)}>{children}</div>
    </motion.section>
  );
}

export function MetricTile({ label, value, unit, delta, deltaTone = 'neutral', code, footnote, className }) {
  const toneClass =
    deltaTone === 'success'
      ? 'text-status-success'
      : deltaTone === 'error'
        ? 'text-status-error'
        : deltaTone === 'warning'
          ? 'text-status-warning'
          : deltaTone === 'signal'
            ? 'text-signal'
            : deltaTone === 'cyan'
              ? 'text-cyan-intel'
              : 'text-ink-muted';
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'workspace-metric bg-surface border border-line/80 rounded-2xl p-5 shadow-paper flex flex-col justify-between gap-2.5 min-w-0 transition-transform duration-200 hover:-translate-y-0.5',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-ink-secondary truncate">{label}</span>
        {code && <span className="font-mono text-[9.5px] text-ink-muted/80">{code}</span>}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="font-serif text-[32px] leading-none font-medium text-ink tabular-nums tracking-[-0.03em]">
          {value}
        </span>
        {unit && <span className="text-[12px] text-ink-muted font-medium">{unit}</span>}
      </div>
      {(delta || footnote) && (
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-line/60">
          <span className={cn('text-[11.5px] font-medium', toneClass)}>{delta || footnote}</span>
          {delta && footnote && <span className="text-[11px] text-ink-muted truncate">{footnote}</span>}
        </div>
      )}
    </motion.div>
  );
}

export function PageHeader({ eyebrow, title, description, actions, breadcrumbs, badge }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }} className="workspace-page-heading pb-6 mb-6 border-b border-line/70 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
      <div className="min-w-0">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <div className="flex items-center gap-2 text-[11.5px] text-ink-muted mb-2 flex-wrap">
            {breadcrumbs.map((b, i) => (
              <React.Fragment key={b.label || i}>
                {i > 0 && <span className="text-line-strong">/</span>}
                <span className={i === breadcrumbs.length - 1 ? 'text-ink font-medium' : ''}>{b.label}</span>
              </React.Fragment>
            ))}
          </div>
        )}
        <div className="flex items-center gap-2.5 flex-wrap mb-1.5">
          {eyebrow && (
            <span className="text-[11.5px] font-semibold text-signal tracking-[0.01em]">{eyebrow}</span>
          )}
          {badge}
        </div>
        <h1 className="font-serif text-[30px] sm:text-[38px] leading-[1.1] tracking-[-0.025em] text-ink font-medium">
          {title}
        </h1>
        {description && <p className="text-[13.5px] text-ink-secondary mt-2 max-w-2xl leading-relaxed">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2.5 flex-wrap shrink-0">{actions}</div>}
    </motion.div>
  );
}

export function ProgressBar({ value = 0, color = '#C47891', height = 6, className, showLabel = false }) {
  const safe = Math.max(0, Math.min(100, value));
  return (
    <div className={cn('w-full', className)}>
      {showLabel && (
        <div className="flex justify-between text-[11.5px] font-medium text-ink-secondary mb-1.5 tabular-nums">
          <span>Progress</span>
          <span className="text-ink font-mono">{safe}%</span>
        </div>
      )}
      <div className="w-full bg-elevated rounded-full overflow-hidden" style={{ height }}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${safe}%` }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export function StatusDot({ color = '#779984', label }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-ink-secondary">
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-line-strong bg-surface/60 px-6 py-14 text-center flex flex-col items-center">
      {Icon && (
        <div className="w-12 h-12 rounded-xl bg-elevated flex items-center justify-center text-ink-muted mb-3">
          <Icon className="w-5 h-5" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <p className="text-xs text-ink-muted mt-1 max-w-sm leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cn('bg-elevated rounded-xl animate-pulse', className)} />;
}

export function Tabs({ tabs, active, onChange, className }) {
  return (
    <div className={cn('inline-flex items-center gap-1 p-1 rounded-xl bg-elevated/90 overflow-x-auto max-w-full', className)} role="tablist">
      {tabs.map((tab) => {
        const isActive = active === tab.id;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative px-3.5 py-2 text-[12.5px] font-semibold whitespace-nowrap transition-colors rounded-lg',
              isActive ? 'text-ink' : 'text-ink-muted hover:text-ink-secondary'
            )}
          >
            {isActive && (
              <motion.span
                layoutId="tab-pill-active"
                className="absolute inset-0 bg-surface rounded-lg shadow-[0_1px_3px_rgba(17,24,20,0.08)]"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-2">
              {tab.code && <span className="font-mono text-[10px] text-signal">{tab.code}</span>}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-elevated text-ink-secondary tabular-nums">
                  {tab.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Modal({ open, onClose, title, code, size = 'md', children, footer }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-charcoal/35 backdrop-blur-[3px]"
          />
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'relative w-full bg-surface border border-line rounded-2xl shadow-float flex flex-col max-h-[90vh] overflow-hidden',
              widths[size] || widths.md
            )}
          >
            <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-line/80">
              <div>
                {code && <div className="text-[11px] font-semibold text-signal mb-0.5">{code}</div>}
                <h3 className="font-serif text-[20px] font-medium text-ink leading-tight">{title}</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-elevated transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1">{children}</div>
            {footer && (
              <div className="px-6 py-3.5 border-t border-line/80 bg-elevated/40 flex items-center justify-end gap-2">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Drawer({ open, onClose, title, code, children, width = 'max-w-lg' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-charcoal/30 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'relative w-full h-full bg-surface border-l border-line flex flex-col shadow-float',
              width
            )}
          >
            <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-line">
              <div>
                {code && <span className="text-[11px] font-semibold text-signal block mb-0.5">{code}</span>}
                <h3 className="font-serif text-xl font-medium text-ink">{title}</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-elevated"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', danger = false }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      code="Please confirm"
      size="sm"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            size="sm"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-3">
        <AlertTriangle className={cn('w-5 h-5 shrink-0 mt-0.5', danger ? 'text-status-error' : 'text-status-warning')} />
        <p className="text-[13.5px] text-ink-secondary leading-relaxed">{message}</p>
      </div>
    </Modal>
  );
}

export function Pagination({ page, totalPages, onPageChange, totalItems }) {
  if (totalPages <= 1 && !totalItems) return null;
  return (
    <div className="flex items-center justify-between gap-3 pt-4 text-[12px] text-ink-muted">
      <span>
        Page <strong className="text-ink">{page}</strong> of {Math.max(1, totalPages)}
        {totalItems !== undefined && ` · ${totalItems} records`}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="px-3 py-1.5 rounded-lg border border-line bg-surface text-ink font-medium disabled:opacity-40 hover:border-signal transition-colors"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="px-3 py-1.5 rounded-lg border border-line bg-surface text-ink font-medium disabled:opacity-40 hover:border-signal transition-colors"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export function ToastViewport() {
  const toasts = useAppStore((s) => s.toasts);
  const dismissToast = useAppStore((s) => s.dismissToast);
  const icons = {
    success: <CheckCircle2 className="w-4 h-4 text-status-success shrink-0" />,
    warning: <AlertTriangle className="w-4 h-4 text-status-warning shrink-0" />,
    error: <AlertCircle className="w-4 h-4 text-status-error shrink-0" />,
    info: <Info className="w-4 h-4 text-cyan-intel shrink-0" />,
  };
  return (
    <div className="fixed bottom-5 right-5 z-[80] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 20, scale: 0.96 }}
            className="pointer-events-auto bg-surface border border-line rounded-xl shadow-float px-4 py-3 flex items-start gap-3"
          >
            {icons[t.tone] || icons.info}
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold text-ink">{t.title}</div>
              {t.message && <div className="text-[12px] text-ink-secondary mt-0.5 leading-snug">{t.message}</div>}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="text-ink-muted hover:text-ink"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export const inputClass =
  'w-full bg-surface border border-line px-3.5 py-2.5 text-[13.5px] text-ink placeholder:text-ink-muted focus:border-signal focus:ring-2 focus:ring-signal/15 focus:outline-none rounded-lg transition-all';

export const labelClass = 'block text-[12px] font-semibold text-ink-secondary mb-1.5';
