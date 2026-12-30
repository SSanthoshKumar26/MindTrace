export const SUBJECTS = [
  { id: 'PHY', name: 'Physics', code: 'PHY', color: '#71AEB6', examWeight: 0.34 },
  { id: 'CHM', name: 'Chemistry', code: 'CHM', color: '#B58A4E', examWeight: 0.33 },
  { id: 'MTH', name: 'Mathematics', code: 'MTH', color: '#426FCA', examWeight: 0.33 },
  { id: 'BIO', name: 'Biology', code: 'BIO', color: '#57977B', examWeight: 0.0 },
  { id: 'SCI', name: 'Science', code: 'SCI', color: '#56A27D', examWeight: 0.34 },
];

export const SUBJECT_MAP = Object.fromEntries(SUBJECTS.map((s) => [s.id, s]));

export const MISTAKE_CATEGORIES = [
  {
    id: 'CONCEPTUAL_GAP',
    label: 'Concept Gap',
    short: 'Conceptual',
    code: 'ERR-01',
    color: '#426FCA',
    description: 'Core mechanism, boundary condition, or derivation misunderstood.',
    strategy: 'Rebuild prerequisite principle before attempting speed drills.',
  },
  {
    id: 'CALCULATION_ERROR',
    label: 'Silly Mistake',
    short: 'Silly',
    code: 'ERR-02',
    color: '#71AEB6',
    description: 'Correct setup, arithmetic/sign/unit slip during execution.',
    strategy: 'Enforce two-line dimensional checks and sign audit before final marking.',
  },
  {
    id: 'FORMULA_RECALL',
    label: 'Forgot Formula',
    short: 'Formula',
    code: 'ERR-03',
    color: '#B58A4E',
    description: 'Wrong constant, coefficient, sign convention, or missing condition.',
    strategy: 'Short interval active recall cards tied to derivation anchors.',
  },
  {
    id: 'TIME_PRESSURE',
    label: 'Ran Out of Time',
    short: 'Pacing',
    code: 'ERR-04',
    color: '#57977B',
    description: 'Rushed guess or abandoned valid method under countdown constraints.',
    strategy: 'Two-pass test triage with 90-second checkpoint markers.',
  },
];

export const CATEGORY_MAP = {
  ...Object.fromEntries(MISTAKE_CATEGORIES.map((c) => [c.id, c])),
  MISINTERPRETATION: { id: 'MISINTERPRETATION', label: 'Question Misinterpretation', short: 'Misread', code: 'ERR-LEGACY', color: '#B96C68', description: 'Legacy sample category.', strategy: 'Review the question constraints before solving.' },
};

export const MASTERY_BANDS = {
  CRITICAL: { id: 'critical', label: 'Critical', min: 0, max: 49, color: '#B96C68', bg: 'rgba(185,108,104,0.16)' },
  DEVELOPING: { id: 'developing', label: 'Developing', min: 50, max: 74, color: '#B58A4E', bg: 'rgba(181,138,78,0.16)' },
  STABLE: { id: 'stable', label: 'Stable', min: 75, max: 100, color: '#57977B', bg: 'rgba(87,151,123,0.16)' },
};

export function getMasteryBand(score) {
  if (score < 50) return MASTERY_BANDS.CRITICAL;
  if (score < 75) return MASTERY_BANDS.DEVELOPING;
  return MASTERY_BANDS.STABLE;
}

export const RESOLUTION_STATUS = [
  { id: 'UNRESOLVED', label: 'Unresolved', color: '#B96C68' },
  { id: 'IN_REVISION', label: 'In Revision', color: '#B58A4E' },
  { id: 'RESOLVED', label: 'Resolved', color: '#57977B' },
];

export const SEVERITY_LEVELS = [
  { id: 'HIGH', label: 'High Impact', color: '#426FCA' },
  { id: 'MEDIUM', label: 'Moderate', color: '#B58A4E' },
  { id: 'LOW', label: 'Low Impact', color: '#71AEB6' },
];

export const KEYBOARD_SHORTCUTS = [
  { keys: ['Ctrl / ⌘', 'K'], action: 'Open Command Palette' },
  { keys: ['G', 'D'], action: 'Go to Academic Overview' },
  { keys: ['G', 'M'], action: 'Go to Mistake Notebook' },
  { keys: ['G', 'R'], action: "Open Today's Fix Queue" },
  { keys: ['G', 'C'], action: 'Open Mistake Capture Studio' },
  { keys: ['G', 'K'], action: 'Open Knowledge Graph' },
  { keys: ['G', 'P'], action: 'Open Adaptive Study Planner' },
  { keys: ['?'], action: 'Toggle Keyboard Shortcuts Sheet' },
  { keys: ['Esc'], action: 'Close Active Modal or Drawer' },
];

export const PLANS = [
  {
    id: 'free',
    code: 'TIER-01',
    name: 'Free Academic Intelligence',
    priceLabel: 'Planned Free Tier',
    billingNote: 'Pricing structure subject to finalization before public launch',
    tagline: 'Core mistake notebook, chapter heatmaps, and daily spaced revision.',
    cta: 'Start in Free Preview',
    highlight: false,
    limits: {
      aiScansPerMonth: 25,
      examsTracked: 3,
      historyDays: 90,
      parentLink: 'Basic summary',
    },
    features: [
      'Manual & image mistake capture (preview quota)',
      'Automated mistake categorization & diagnosis preview',
      "Today's Fix adaptive revision queue",
      'Chapter mastery heatmap across subjects',
      'Basic exam readiness estimate',
      'Student-controlled data export (JSON)',
    ],
  },
  {
    id: 'premium',
    code: 'TIER-02',
    name: 'Premium Learning Intelligence',
    priceLabel: 'Pricing To Be Announced',
    billingNote: 'Early access simulation available in this frontend prototype',
    tagline: 'Full Mistake DNA clustering, concept graph, and seven-day exam rescue planning.',
    cta: 'Preview Premium Console',
    highlight: true,
    limits: {
      aiScansPerMonth: 300,
      examsTracked: 'Unlimited',
      historyDays: 'Full archive',
      parentLink: 'Consent-scoped weekly digest',
    },
    features: [
      'Expanded OCR & AI diagnosis quota',
      'Cross-chapter Mistake DNA pattern detection',
      'Interactive Concept Dependency Graph',
      'Academic Digital Twin retention modeling',
      'Seven-Day Exam Rescue Plan generator',
      'Multi-exam readiness forecasting with confidence bounds',
      'Consent-based Parent Progress portal access',
    ],
  },
];
