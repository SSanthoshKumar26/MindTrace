import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow, parseISO, addDays, differenceInCalendarDays } from 'date-fns';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatShortDate(dateStr) {
  if (!dateStr) return '—';
  try {
    return format(typeof dateStr === 'string' ? parseISO(dateStr) : dateStr, 'dd MMM');
  } catch {
    return String(dateStr);
  }
}

export function formatFullDate(dateStr) {
  if (!dateStr) return '—';
  try {
    return format(typeof dateStr === 'string' ? parseISO(dateStr) : dateStr, 'dd MMM yyyy');
  } catch {
    return String(dateStr);
  }
}

export function formatRelative(dateStr) {
  if (!dateStr) return '—';
  try {
    return formatDistanceToNow(typeof dateStr === 'string' ? parseISO(dateStr) : dateStr, {
      addSuffix: true,
    });
  } catch {
    return 'recently';
  }
}

export function daysUntil(dateStr) {
  if (!dateStr) return 0;
  try {
    return differenceInCalendarDays(parseISO(dateStr), new Date());
  } catch {
    return 0;
  }
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/**
 * Lightweight SM-2-inspired spaced repetition interval calculator.
 * Deterministic and easy to swap with backend scheduling later.
 */
export function computeNextRevision({ correct, confidence = 3, difficulty = 3, priorInterval = 1 }) {
  const baseDate = new Date();
  let nextIntervalDays;
  if (!correct) {
    nextIntervalDays = 1;
  } else {
    const confFactor = 0.75 + confidence * 0.18; // 0.93 to 1.65
    const diffFactor = 1.28 - difficulty * 0.12; // 1.16 to 0.68
    const scaled = Math.round(Math.max(1, priorInterval) * 2.1 * confFactor * diffFactor);
    nextIntervalDays = clamp(scaled, 2, 30);
  }
  return {
    intervalDays: nextIntervalDays,
    nextReviewDate: addDays(baseDate, nextIntervalDays).toISOString().slice(0, 10),
  };
}

export function generateId(prefix = 'ID') {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefix}-${rand}`;
}

export function getPasswordStrength(password = '') {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  const labels = ['Empty', 'Weak', 'Fair', 'Moderate', 'Strong', 'High Integrity'];
  const colors = ['#948897', '#B96B77', '#B96B77', '#C5A9BF', '#779984', '#B69AC3'];
  return { score, label: labels[score], color: colors[score] };
}

export function downloadJsonFile(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
