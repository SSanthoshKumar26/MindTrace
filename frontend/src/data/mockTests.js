export const PERFORMANCE_TIMELINE = [
  { label: 'Test 01', date: '2026-10-12', overall: 54, physics: 49, chemistry: 56, maths: 57, readiness: 51 },
  { label: 'Test 02', date: '2026-10-26', overall: 58, physics: 52, chemistry: 60, maths: 62, readiness: 55 },
  { label: 'Test 03', date: '2026-11-09', overall: 56, physics: 48, chemistry: 59, maths: 61, readiness: 57 },
  { label: 'Test 04', date: '2026-11-23', overall: 63, physics: 57, chemistry: 65, maths: 67, readiness: 61 },
  { label: 'Test 05', date: '2026-12-07', overall: 67, physics: 60, chemistry: 68, maths: 73, readiness: 65 },
  { label: 'Test 06', date: '2026-12-18', overall: 71, physics: 63, chemistry: 72, maths: 78, readiness: 69 },
  { label: 'Test 07', date: '2026-12-23', overall: 73, physics: 65, chemistry: 74, maths: 80, readiness: 72 },
];

export const WEEKLY_PROGRESS = [
  { day: 'Mon', captured: 3, revised: 6, accuracy: 67, minutes: 95 },
  { day: 'Tue', captured: 2, revised: 8, accuracy: 75, minutes: 112 },
  { day: 'Wed', captured: 4, revised: 5, accuracy: 60, minutes: 84 },
  { day: 'Thu', captured: 1, revised: 9, accuracy: 78, minutes: 120 },
  { day: 'Fri', captured: 2, revised: 7, accuracy: 71, minutes: 98 },
  { day: 'Sat', captured: 3, revised: 11, accuracy: 82, minutes: 145 },
  { day: 'Sun', captured: 1, revised: 6, accuracy: 83, minutes: 88 },
];

export const MISTAKE_DNA_SHIFTS = [
  { test: 'T1', conceptual: 9, calculation: 6, formula: 5, misread: 4, pacing: 3 },
  { test: 'T2', conceptual: 8, calculation: 5, formula: 4, misread: 4, pacing: 4 },
  { test: 'T3', conceptual: 9, calculation: 7, formula: 3, misread: 5, pacing: 3 },
  { test: 'T4', conceptual: 6, calculation: 6, formula: 3, misread: 3, pacing: 2 },
  { test: 'T5', conceptual: 5, calculation: 5, formula: 2, misread: 3, pacing: 3 },
  { test: 'T6', conceptual: 4, calculation: 4, formula: 2, misread: 2, pacing: 2 },
  { test: 'T7', conceptual: 4, calculation: 3, formula: 1, misread: 2, pacing: 1 },
];

export const RETENTION_SERIES = [
  { window: 'Day 0', withoutRevision: 100, withMindTrace: 100 },
  { window: 'Day 1', withoutRevision: 58, withMindTrace: 89 },
  { window: 'Day 3', withoutRevision: 41, withMindTrace: 84 },
  { window: 'Day 7', withoutRevision: 29, withMindTrace: 81 },
  { window: 'Day 14', withoutRevision: 21, withMindTrace: 78 },
  { window: 'Day 30', withoutRevision: 15, withMindTrace: 74 },
];

export const REVISION_HISTORY_LOG = [
  { id: 'REV-101', date: '2026-12-24', completed: 8, correct: 7, overdue: 0, avgConfidence: 4.1, minutes: 34 },
  { id: 'REV-102', date: '2026-12-23', completed: 6, correct: 5, overdue: 1, avgConfidence: 3.8, minutes: 27 },
  { id: 'REV-103', date: '2026-12-22', completed: 9, correct: 6, overdue: 0, avgConfidence: 3.5, minutes: 42 },
  { id: 'REV-104', date: '2026-12-21', completed: 7, correct: 6, overdue: 0, avgConfidence: 4.0, minutes: 31 },
  { id: 'REV-105', date: '2026-12-20', completed: 5, correct: 3, overdue: 2, avgConfidence: 3.1, minutes: 24 },
  { id: 'REV-106', date: '2026-12-19', completed: 10, correct: 8, overdue: 0, avgConfidence: 4.2, minutes: 46 },
  { id: 'REV-107', date: '2026-12-18', completed: 6, correct: 4, overdue: 1, avgConfidence: 3.3, minutes: 29 },
  { id: 'REV-108', date: '2026-12-17', completed: 7, correct: 5, overdue: 0, avgConfidence: 3.7, minutes: 33 },
  { id: 'REV-109', date: '2026-12-16', completed: 4, correct: 3, overdue: 2, avgConfidence: 3.0, minutes: 18 },
  { id: 'REV-110', date: '2026-12-15', completed: 8, correct: 7, overdue: 0, avgConfidence: 4.3, minutes: 38 },
];

export const RECENT_TEST_LIST = [
  { id: 'TST-07', title: 'JEE Main Full Mock #07', date: '2026-12-23', score: 219, outOf: 300, accuracy: 73, mistakesLogged: 7 },
  { id: 'TST-06', title: 'Physics Pre-Board Paper B', date: '2026-12-18', score: 57, outOf: 70, accuracy: 81, mistakesLogged: 4 },
  { id: 'TST-05', title: 'Calculus & Diff. Eq. Sprint', date: '2026-12-07', score: 68, outOf: 100, accuracy: 68, mistakesLogged: 6 },
  { id: 'TST-04', title: 'Physical Chemistry Unit Test', date: '2026-11-23', score: 63, outOf: 100, accuracy: 63, mistakesLogged: 5 },
];
