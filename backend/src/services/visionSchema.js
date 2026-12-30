const VALID_ASSESSMENTS = ['Correct', 'Partially Correct', 'Incorrect', 'Unclear'];
const VALID_MISTAKE_TYPES = ['conceptual', 'formula', 'calculation', 'unit', 'reasoning'];

const str = (value, max = 12000) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

const strArray = (value, maxItems = 25, maxLen = 1000) =>
  Array.isArray(value)
    ? value
        .filter((item) => typeof item === 'string')
        .map((item) => item.trim().slice(0, maxLen))
        .filter(Boolean)
        .slice(0, maxItems)
    : [];

function sanitizeMistakeTypes(value) {
  if (!Array.isArray(value)) return [];
  const normalized = value
    .filter((item) => typeof item === 'string')
    .map((item) => item.trim().toLowerCase())
    .map((item) => {
      if (item.includes('concept')) return 'conceptual';
      if (item.includes('formula') || item.includes('equation')) return 'formula';
      if (item.includes('calc') || item.includes('arith') || item.includes('sign')) return 'calculation';
      if (item.includes('unit') || item.includes('dimension')) return 'unit';
      if (item.includes('reason') || item.includes('logic') || item.includes('step') || item.includes('misread')) return 'reasoning';
      return VALID_MISTAKE_TYPES.includes(item) ? item : null;
    })
    .filter(Boolean);
  return [...new Set(normalized)];
}

function buildVisionPrompt({ text = '', studentAnswer = '', explanationLanguage = 'English', syllabus = [], retryMode = false }) {
  const syllabusOptions = syllabus.map((item) => ({
    id: String(item._id),
    subject: item.subject,
    chapter: item.chapter,
    topics: item.topics || [],
  }));

  const lines = [
    retryMode
      ? 'RETRY PASS — Inspect the uploaded image closely, zooming mentally into every handwritten line, subscript, superscript, fraction, sign (+/-), unit, MCQ choice, and diagram label before answering.'
      : 'You are an expert multimodal academic tutor analyzing a student question/answer-sheet image in one pass.',
    'Perform direct visual extraction of BOTH the printed/handwritten question AND the student’s handwritten solution/answer, then solve and diagnose carefully.',
    'Return exactly ONE valid JSON object with these keys:',
    '{',
    '  "questionText": string,',
    '  "questions": [{ "questionText": string, "studentAnswer": string, "answerAssessment": "Correct"|"Partially Correct"|"Incorrect"|"Unclear", "correctAnswer": string, "stepByStepSolution": string, "conceptExplanation": string, "diagnosis": string, "mistakeTypes": string[] }],',
    '  "options": string[],',
    '  "equations": string[],',
    '  "diagramDescription": string,',
    '  "visibleStudentAnswer": string,',
    '  "subject": string,',
    '  "syllabusId": string,',
    '  "uncertaintyFlags": string[],',
    '  "correctAnswer": string,',
    '  "stepByStepSolution": string,',
    '  "conceptExplanation": string,',
    '  "diagnosis": string,',
    '  "mistakeTypes": ("conceptual"|"formula"|"calculation"|"unit"|"reasoning")[],',
    '  "answerAssessment": "Correct"|"Partially Correct"|"Incorrect"|"Unclear"',
    '}',
    'Rules:',
    '- Transcribe visible text, MCQ choices, mathematical symbols, equations, fractions, powers, units, and handwritten steps faithfully. Never fabricate cropped, blank, or illegible text.',
    '- Describe only visible diagram elements, labels, circuit connections, arrows, and given values.',
    '- Classify answerAssessment as EXACTLY one of: "Correct", "Partially Correct", "Incorrect", "Unclear".',
    '- An incorrect student answer is a valid result — do NOT refuse or fail because the student is wrong.',
    '- When an image contains multiple numbered questions, return every visible question in questions[] as a separate object, in page order. Pair each student answer with its question and assess each separately. Never merge two numbered questions into one questionText.',
    '- Also populate the legacy top-level fields using the first question so older clients can still read the response.',
    '- If no student answer exists anywhere in the image or separate input, set answerAssessment to "Unclear" and explain the solution neutrally without inventing a student mistake.',
    '- When mistakes exist, populate mistakeTypes using any applicable labels from ["conceptual", "formula", "calculation", "unit", "reasoning"]. If the answer is Correct, return [].',
    '- Keep diagnosis concise, specific to the student’s exact written line/step, and easy for a student to understand.',
    '- Provide clear numbered stepByStepSolution and simple conceptExplanation.',
    '- Write explanations, diagnosis, and solution steps in the requested explanationLanguage (English or simple Hinglish).',
    '- Select syllabusId strictly from the supplied officialSyllabus list; return "" if no exact chapter matches.',
    '- Add brief uncertaintyFlags only for genuinely blurry, cut-off, or ambiguous characters.',
    `explanationLanguage: ${explanationLanguage}`,
    `officialSyllabus: ${JSON.stringify(syllabusOptions)}`,
  ];

  if (text.trim()) lines.push(`manualQuestionText (treat image as authoritative if they differ): ${text.trim()}`);
  if (studentAnswer.trim()) lines.push(`studentAnswerProvidedSeparately: ${studentAnswer.trim()}`);

  return lines.join('\n');
}

function normalizeVisionResponse(raw, { manualText = '', studentAnswer = '' } = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Model returned non-object JSON payload.');
  }

  const questionText = str(raw.questionText) || str(manualText);
  const visibleStudentAnswer = str(raw.visibleStudentAnswer);
  const answerAssessment = VALID_ASSESSMENTS.includes(raw.answerAssessment) ? raw.answerAssessment : 'Unclear';
  const conceptExplanation = str(raw.conceptExplanation) || str(raw.explanation);
  const questions = Array.isArray(raw.questions) ? raw.questions.slice(0, 30).map((item) => ({
    questionText: str(item?.questionText),
    studentAnswer: str(item?.studentAnswer || item?.visibleStudentAnswer),
    answerAssessment: VALID_ASSESSMENTS.includes(item?.answerAssessment) ? item.answerAssessment : 'Unclear',
    correctAnswer: str(item?.correctAnswer),
    stepByStepSolution: str(item?.stepByStepSolution),
    conceptExplanation: str(item?.conceptExplanation || item?.explanation),
    diagnosis: str(item?.diagnosis),
    mistakeTypes: sanitizeMistakeTypes(item?.mistakeTypes),
  })).filter((item) => item.questionText) : [];

  return {
    questionText,
    options: strArray(raw.options, 20, 1000),
    equations: strArray(raw.equations, 30, 1000),
    diagramDescription: str(raw.diagramDescription, 4000),
    visibleStudentAnswer,
    studentAnswer: str(studentAnswer) || visibleStudentAnswer,
    subject: str(raw.subject, 100),
    syllabusId: str(raw.syllabusId, 100),
    uncertaintyFlags: strArray(raw.uncertaintyFlags, 20, 500),
    correctAnswer: str(raw.correctAnswer),
    stepByStepSolution: str(raw.stepByStepSolution),
    conceptExplanation,
    explanation: conceptExplanation,
    diagnosis: str(raw.diagnosis),
    mistakeTypes: sanitizeMistakeTypes(raw.mistakeTypes),
    answerAssessment,
    questions: questions.length ? questions : [{ questionText, studentAnswer: str(studentAnswer) || visibleStudentAnswer, answerAssessment, correctAnswer: str(raw.correctAnswer), stepByStepSolution: str(raw.stepByStepSolution), conceptExplanation, diagnosis: str(raw.diagnosis), mistakeTypes: sanitizeMistakeTypes(raw.mistakeTypes) }],
  };
}

const REFUSAL_PATTERNS = [
  /cannot (?:see|read|view|access|analyze) (?:the )?image/i,
  /no image (?:was )?(?:provided|attached|received)/i,
  /unable to process (?:the )?image/i,
  /i(?:'| a)m sorry,?\s*i can(?:'|no)t/i,
];

function validateVisionResult(result, { manualText = '', hasImage = true } = {}) {
  if (!result || typeof result !== 'object') {
    return { valid: false, reason: 'Empty or non-object response.' };
  }

  const questionLen = (result.questionText || '').replace(/\s+/g, '').length;
  if (!questionLen && !manualText.trim()) {
    return { valid: false, reason: 'Could not extract the question text from the image.' };
  }
  if (questionLen > 0 && questionLen < 8 && !manualText.trim()) {
    return { valid: false, reason: 'Extracted question text is too short or incomplete.' };
  }

  const requiredFields = ['correctAnswer', 'stepByStepSolution', 'conceptExplanation', 'diagnosis'];
  const missing = requiredFields.filter((key) => !result[key] || result[key].trim().length < 4);
  if (missing.length > 0) {
    return { valid: false, reason: `Incomplete analysis; missing: ${missing.join(', ')}.` };
  }

  const combined = `${result.questionText}\n${result.diagnosis}`.slice(0, 1500);
  if (hasImage && REFUSAL_PATTERNS.some((pattern) => pattern.test(combined)) && questionLen < 30) {
    return { valid: false, reason: 'Model reported it could not inspect the image.' };
  }

  return { valid: true, reason: '' };
}

function parseJsonPayload(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new Error('Model returned empty content.');
  }
  const cleaned = rawText.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  return JSON.parse(cleaned);
}

function safeErrorMessage(error) {
  if (!error) return 'Unknown error';
  const msg = String(error.message || error);
  return msg
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[REDACTED_KEY]')
    .replace(/gsk_[0-9A-Za-z\-_]{20,}/g, '[REDACTED_KEY]')
    .replace(/Bearer\s+\S+/gi, 'Bearer [REDACTED]')
    .slice(0, 260);
}

module.exports = {
  VALID_ASSESSMENTS,
  VALID_MISTAKE_TYPES,
  buildVisionPrompt,
  normalizeVisionResponse,
  validateVisionResult,
  parseJsonPayload,
  safeErrorMessage,
};
