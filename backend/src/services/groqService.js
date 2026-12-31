const { env } = require('../config/env');
const { AppError } = require('../utils/AppError');
const {
  buildVisionPrompt,
  normalizeVisionResponse,
  validateVisionResult,
  parseJsonPayload,
  safeErrorMessage,
} = require('./visionSchema');

const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';

async function analyzeImageWithGroq({
  imageBase64,
  images = [],
  mimeType = 'image/jpeg',
  text = '',
  studentAnswer = '',
  explanationLanguage = 'English',
  syllabus = [],
  model = env.GROQ_VISION_MODEL,
  apiKey = env.GROQ_API_KEY,
  retryMode = false,
  timeoutMs = retryMode ? 18000 : 25000,
}) {
  if (!apiKey) {
    throw new AppError(503, 'Groq Vision API key is not configured on the server.', 'GROQ_NOT_CONFIGURED');
  }
  if (!model) {
    throw new AppError(503, 'No vision-capable Groq model is configured on the server.', 'GROQ_MODEL_MISSING');
  }

  const prompt = buildVisionPrompt({ text, studentAnswer, explanationLanguage, syllabus, retryMode });
  const imageInputs = images.length ? images : imageBase64 ? [{ imageBase64, mimeType }] : [];

  let response;
  try {
    response = await fetch(GROQ_CHAT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: retryMode ? 0.05 : 0.12,
        max_tokens: retryMode ? 2400 : 1800,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You are a precise multimodal Science, Physics, Chemistry, and Mathematics tutor. Use the supplied class and board syllabus to choose the subject and exact chapter. Always respond with a single valid JSON object matching the requested schema.',
          },
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              ...imageInputs.map((image) => ({ type: 'image_url', image_url: { url: `data:${image.mimeType || 'image/jpeg'};base64,${image.imageBase64}` } })),
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      throw new AppError(504, `Groq Vision (${model}) timed out.`, 'GROQ_TIMEOUT');
    }
    throw new AppError(502, `Groq Vision network error: ${safeErrorMessage(error)}`, 'GROQ_NETWORK_ERROR');
  }

  if (!response.ok) {
    const details = await response.json().catch(() => ({}));
    const providerMessage = safeErrorMessage(details.error?.message || `HTTP ${response.status}`);
    if ([401, 403].includes(response.status)) {
      throw new AppError(503, 'Groq rejected the configured API credential.', 'GROQ_CONFIGURATION_ERROR');
    }
    if (response.status === 429) {
      throw new AppError(503, 'Groq is temporarily rate limited.', 'GROQ_PROVIDER_LIMIT');
    }
    if (response.status === 400 && /content must be a string|vision|image/i.test(providerMessage)) {
      throw new AppError(422, `Configured Groq model (${model}) does not support image input.`, 'GROQ_NOT_VISION_MODEL');
    }
    throw new AppError(502, providerMessage, 'GROQ_REQUEST_FAILED');
  }

  let parsed;
  try {
    const payload = await response.json();
    const rawContent = payload.choices?.[0]?.message?.content;
    parsed = parseJsonPayload(rawContent);
  } catch (error) {
    throw new AppError(502, `Groq Vision returned unreadable JSON: ${safeErrorMessage(error)}`, 'GROQ_INVALID_RESPONSE');
  }

  const normalized = normalizeVisionResponse(parsed, { manualText: text, studentAnswer });
  const check = validateVisionResult(normalized, { manualText: text, hasImage: true });
  if (!check.valid) {
    throw new AppError(502, check.reason, 'GROQ_UNUSABLE_OUTPUT');
  }

  return normalized;
}

async function solveQuestion({
  extraction,
  studentAnswer = '',
  explanationLanguage = 'English',
  subject = '',
  chapter = '',
  syllabus = [],
  model = env.GROQ_MODEL,
}) {
  if (!env.GROQ_API_KEY) {
    throw new AppError(503, 'Solution generation is unavailable until Groq is configured.', 'GROQ_NOT_CONFIGURED');
  }

  const system = [
    'You are a careful tutor helping a student understand a mistake.',
    'Return a single JSON object with exactly these fields: correctAnswer (string), stepByStepSolution (string), conceptExplanation (string), diagnosis (string), mistakeTypes (array of strings from conceptual|formula|calculation|unit|reasoning), answerAssessment (string), syllabusId (string).',
    'Never invent unreadable details. Give a checked correct answer, numbered solution steps, simple concept explanation, and concise diagnosis.',
    'Set answerAssessment to exactly Correct, Partially Correct, Incorrect, or Unclear. An incorrect answer is a valid analysis result.',
    'Use the requested explanationLanguage (English or simple Hinglish). Select syllabusId only from the supplied officialSyllabus list or return "".',
  ].join(' ');

  const input = {
    explanationLanguage,
    syllabusContext: { subject, chapter },
    questionText: extraction.questionText,
    options: extraction.options || [],
    equations: extraction.equations || [],
    diagramDescription: extraction.diagramDescription || '',
    studentAnswer: studentAnswer || extraction.visibleStudentAnswer || '',
    officialSyllabus: syllabus.map((item) => ({
      id: String(item._id),
      subject: item.subject,
      chapter: item.chapter,
      topics: item.topics || [],
    })),
  };

  let response;
  try {
    response = await fetch(GROQ_CHAT_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        temperature: 0.15,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: JSON.stringify(input) },
        ],
      }),
      signal: AbortSignal.timeout(35000),
    });
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      throw new AppError(504, 'Groq took too long to respond.', 'GROQ_TIMEOUT');
    }
    throw new AppError(502, `Groq network error: ${safeErrorMessage(error)}`, 'GROQ_NETWORK_ERROR');
  }

  if (!response.ok) {
    const details = await response.json().catch(() => ({}));
    if ([401, 403].includes(response.status)) throw new AppError(503, 'Groq is not configured correctly on the server.', 'GROQ_CONFIGURATION_ERROR');
    if (response.status === 429) throw new AppError(503, 'Groq is temporarily rate limited. Try again shortly.', 'GROQ_PROVIDER_LIMIT');
    throw new AppError(502, safeErrorMessage(details.error?.message || 'Groq could not generate the solution.'), 'GROQ_REQUEST_FAILED');
  }

  let parsed;
  try {
    const payload = await response.json();
    parsed = parseJsonPayload(payload.choices?.[0]?.message?.content);
  } catch (error) {
    throw new AppError(502, `Groq returned unreadable solution data: ${safeErrorMessage(error)}`, 'GROQ_INVALID_RESPONSE');
  }

  const normalized = normalizeVisionResponse(
    { ...parsed, questionText: extraction.questionText, visibleStudentAnswer: studentAnswer || extraction.visibleStudentAnswer || '' },
    { manualText: extraction.questionText, studentAnswer }
  );
  const check = validateVisionResult(normalized, { manualText: extraction.questionText, hasImage: false });
  if (!check.valid) throw new AppError(502, check.reason, 'GROQ_UNUSABLE_OUTPUT');
  return normalized;
}

async function answerStudyDoubt({ messages, mode = 'explain', explanationLanguage = 'English', context = '', apiKey = env.GROQ_API_KEY, model = env.GROQ_MODEL }) {
  if (!apiKey) throw new AppError(503, 'The study tutor is unavailable until Groq is configured.', 'GROQ_NOT_CONFIGURED');
  if (!Array.isArray(messages) || !messages.length || messages.length > 16) throw new AppError(422, 'Send between 1 and 16 conversation turns.', 'INVALID_TUTOR_MESSAGES');
  const allowedModes = ['explain', 'hint', 'solve', 'check'];
  if (!allowedModes.includes(mode) || !['English', 'Hinglish'].includes(explanationLanguage)) throw new AppError(422, 'Tutor mode or language is invalid.', 'INVALID_TUTOR_MODE');
  const system = [
    'You are MindTrace Study Coach, a patient tutor for Indian Class 9-12 students preparing for Boards, JEE, NEET, and CUET.',
    `Reply in ${explanationLanguage}.`,
    `Mode: ${mode}. In hint mode, give one useful hint and ask the student to try before revealing the full answer. In check mode, assess the student's submitted work, identify the first incorrect step, and praise correct reasoning. In solve mode, provide a checked numbered solution. In explain mode, teach the underlying concept with a small example and a quick check question.`,
    'Use readable maths notation, state assumptions, and never invent unreadable question details. Keep the response clear and actionable. Do not claim certainty when information is missing.',
    'Write complete sentences in short paragraphs. Use short headings and numbered steps for longer explanations. Never use Markdown tables, pipe-separated rows, raw LaTeX commands, or long unbroken lines. Put equations on their own lines using simple readable notation. End with one brief, relevant closing sentence.',
    context ? `Saved question context:\n${context.slice(0, 10000)}` : '',
  ].filter(Boolean).join('\n');
  const normalized = messages.map((message) => {
    if (!message || !['user', 'assistant'].includes(message.role) || typeof message.content !== 'string') throw new AppError(422, 'Tutor messages must contain user/assistant text.', 'INVALID_TUTOR_MESSAGES');
    return { role: message.role, content: message.content.slice(0, 6000) };
  });
  let response;
  try {
    response = await fetch(GROQ_CHAT_URL, { method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model, temperature: 0.35, max_tokens: 1400, messages: [{ role: 'system', content: system }, ...normalized] }), signal: AbortSignal.timeout(30000) });
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') throw new AppError(504, 'The study tutor took too long to respond.', 'TUTOR_TIMEOUT');
    throw new AppError(502, `Study tutor network error: ${safeErrorMessage(error)}`, 'TUTOR_NETWORK_ERROR');
  }
  if (!response.ok) {
    const details = await response.json().catch(() => ({}));
    if (response.status === 429) throw new AppError(503, 'The study tutor is temporarily busy. Try again shortly.', 'TUTOR_PROVIDER_LIMIT');
    throw new AppError(502, safeErrorMessage(details.error?.message || 'The study tutor could not answer.'), 'TUTOR_REQUEST_FAILED');
  }
  const payload = await response.json(); const answer = payload.choices?.[0]?.message?.content?.trim();
  if (!answer) throw new AppError(502, 'The study tutor returned an empty answer.', 'TUTOR_EMPTY_RESPONSE');
  return { answer, model, provider: 'groq' };
}

module.exports = { analyzeImageWithGroq, solveQuestion, answerStudyDoubt };

