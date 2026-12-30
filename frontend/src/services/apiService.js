import { MISTAKE_CATEGORIES } from '@/constants/taxonomy';

/**
 * Modular frontend service layer.
 * Every asynchronous call simulates latency locally so future Node.js + Express
 * REST endpoints can replace the internals without rewriting UI components.
 */

const delay = (ms = 320) => new Promise((resolve) => setTimeout(resolve, ms));

const KEYWORD_CATEGORY_RULES = [
  { id: 'CALCULATION_ERROR', terms: ['incorrect', 'except', 'not ', 'midpoint', 'false', 'read', 'skip', 'wrong option'] },
  { id: 'FORMULA_RECALL', terms: ['formula', 'constant', 'dilute', 'conc', 'nernst', 'leibniz', 'equation', 'law', 'reagent'] },
  { id: 'CALCULATION_ERROR', terms: ['sign', 'divide', 'unit', 'kj', 'arithmetic', 'forgot', 'minus', 'factor'] },
  { id: 'TIME_PRESSURE', terms: ['time', 'timer', 'rushed', 'blank', 'panic', 'countdown', 'speed'] },
];

export const mistakeService = {
  async simulateAnalysis({ question = '', studentAnswer = '', correctAnswer = '', subjectId = 'PHY', chapterId = '' }) {
    await delay(950);
    const haystack = `${question} ${studentAnswer} ${correctAnswer}`.toLowerCase();
    let matchedId = 'CONCEPTUAL_GAP';
    for (const rule of KEYWORD_CATEGORY_RULES) {
      if (rule.terms.some((t) => haystack.includes(t))) {
        matchedId = rule.id;
        break;
      }
    }
    const categoryMeta = MISTAKE_CATEGORIES.find((c) => c.id === matchedId) || MISTAKE_CATEGORIES[0];
    return {
      simulated: true,
      suggestedCategory: matchedId,
      suggestedSeverity: matchedId === 'CONCEPTUAL_GAP' ? 'HIGH' : 'MEDIUM',
      confidenceEstimate: 0.72 + (question.length % 19) * 0.01,
      diagnosis: `[SIMULATED ANALYSIS] Detected signals consistent with a ${categoryMeta.label}. ${categoryMeta.description}`,
      explanation: correctAnswer
        ? `Compare your reasoning ("${(studentAnswer || 'unrecorded').slice(0, 80)}") against the target outcome ("${correctAnswer.slice(0, 80)}"). Anchor the intermediate step before reattempting under timed conditions.`
        : 'Confirm the governing boundary condition, sign convention, and unit consistency before committing to a final response.',
      relatedConcepts:
        subjectId === 'PHY'
          ? ['Sign convention audit', 'Boundary condition', 'Vector direction']
          : subjectId === 'CHM'
            ? ['Reaction condition', 'Stoichiometry check', 'SI units']
            : ['Domain restriction', 'Symmetry check', 'Edge verification'],
      recommendedIntervalDays: matchedId === 'CONCEPTUAL_GAP' ? 1 : 2,
      chapterId,
    };
  },

  async simulateOcrExtraction(fileName = 'capture.jpg') {
    await delay(800);
    return {
      simulated: true,
      extractedText:
        `[SIMULATED OCR from "${fileName}"] A conducting loop of area A enters a uniform magnetic field B perpendicular to its plane at constant speed v. Identify the direction of induced current and explain how the opposing magnetic force evolves while entering.`,
      detectedSubject: 'PHY',
      detectedChapterId: 'PHY-12-03',
      qualityScore: 0.86,
      warning: 'Handwritten symbols should be manually verified before saving.',
    };
  },
};

export const plannerService = {
  async regenerateWeeklyPlan(chapters = []) {
    await delay(650);
    const sorted = [...chapters].sort((a, b) => a.mastery - b.mastery).slice(0, 8);
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return sorted.map((ch, idx) => ({
      id: `TSK-GEN-${Date.now()}-${idx}`,
      day: days[idx % 7],
      subjectId: ch.subjectId,
      chapterId: ch.id,
      title: `Targeted recovery: ${ch.name} (${ch.topics?.[0]?.name || 'Core principles'})`,
      minutes: ch.mastery < 50 ? 60 : 45,
      priority: ch.mastery < 50 ? 'HIGH' : ch.mastery < 70 ? 'MEDIUM' : 'LOW',
      completed: false,
      missed: false,
    }));
  },
};

