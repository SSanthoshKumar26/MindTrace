const { env } = require('../config/env');
const { AppError } = require('../utils/AppError');
const {
  buildVisionPrompt,
  normalizeVisionResponse,
  validateVisionResult,
  parseJsonPayload,
  safeErrorMessage,
} = require('./visionSchema');

async function analyzeImageWithGemini({
  imageBase64,
  images = [],
  mimeType = 'image/jpeg',
  text = '',
  studentAnswer = '',
  explanationLanguage = 'English',
  syllabus = [],
  model = env.GEMINI_MODEL,
  timeoutMs = 45000,
}) {
  if (!env.GEMINI_API_KEY) {
    throw new AppError(503, 'Gemini Vision fallback is not configured on the server.', 'GEMINI_NOT_CONFIGURED');
  }
  if (!imageBase64 && !text.trim()) {
    throw new AppError(422, 'Provide an image or question text to analyze.', 'INVALID_REQUEST');
  }
  const imageInputs = images.length ? images : imageBase64 ? [{ imageBase64, mimeType }] : [];
  if (imageInputs.some((image) => !/^image\/(jpeg|png|webp)$/.test(image.mimeType || 'image/jpeg') || Buffer.from(image.imageBase64 || '', 'base64').length > 5 * 1024 * 1024)) {
    throw new AppError(422, 'Provide a JPEG, PNG, or WebP image no larger than 5 MB.', 'INVALID_IMAGE');
  }

  const instructions = buildVisionPrompt({ text, studentAnswer, explanationLanguage, syllabus, retryMode: false });
  const parts = [{ text: instructions }];
  for (const image of imageInputs) parts.push({ inline_data: { mime_type: image.mimeType || 'image/jpeg', data: image.imageBase64 } });

  let response;
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
        }),
        signal: AbortSignal.timeout(timeoutMs),
      }
    );
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      throw new AppError(504, `Gemini Vision (${model}) timed out.`, 'GEMINI_TIMEOUT');
    }
    throw new AppError(502, `Gemini network error: ${safeErrorMessage(error)}`, 'GEMINI_NETWORK_ERROR');
  }

  if (!response.ok) {
    const details = await response.json().catch(() => ({}));
    const providerMessage = safeErrorMessage(details.error?.message || `HTTP ${response.status}`);
    if ([400, 415].includes(response.status)) {
      throw new AppError(422, 'Gemini could not process this image. Try a clearer JPEG, PNG, or WebP image.', 'GEMINI_INVALID_INPUT');
    }
    if ([401, 403].includes(response.status)) {
      throw new AppError(503, 'Gemini API key was rejected or lacks permission. Check backend GEMINI_API_KEY.', 'GEMINI_CONFIGURATION_ERROR');
    }
    if (response.status === 429) {
      throw new AppError(503, 'Gemini is temporarily rate limited. Try again shortly.', 'GEMINI_PROVIDER_LIMIT');
    }
    if (response.status === 404) {
      throw new AppError(503, `Configured Gemini model (${model}) is unavailable. Update GEMINI_MODEL in backend .env.`, 'GEMINI_MODEL_UNAVAILABLE');
    }
    throw new AppError(502, providerMessage, 'GEMINI_REQUEST_FAILED');
  }

  let parsed;
  try {
    const payload = await response.json();
    const raw = payload.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('');
    parsed = parseJsonPayload(raw);
  } catch (error) {
    throw new AppError(502, `Gemini returned unreadable JSON: ${safeErrorMessage(error)}`, 'GEMINI_INVALID_RESPONSE');
  }

  const normalized = normalizeVisionResponse(parsed, { manualText: text, studentAnswer });
  const check = validateVisionResult(normalized, { manualText: text, hasImage: imageInputs.length > 0 });
  if (!check.valid) {
    throw new AppError(502, check.reason, 'GEMINI_UNUSABLE_OUTPUT');
  }

  return normalized;
}

async function answerStudyDoubtWithGemini({ messages, mode, explanationLanguage, context = '', timeoutMs = 35000 }) {
  if (!env.GEMINI_API_KEY) throw new AppError(503, 'Gemini tutor fallback is not configured on the server.', 'GEMINI_NOT_CONFIGURED');
  const system = [
    'You are MindTrace Study Coach, a patient tutor for Indian Class 9–12 students.',
    `Reply in ${explanationLanguage}. Tutor mode: ${mode}.`,
    'In hint mode give one hint without revealing the full solution. In check mode find the first incorrect step. In solve mode give a checked numbered solution. In explain mode teach the concept and end with a quick check question.',
    'Use readable maths notation, state assumptions, and do not invent unreadable details.',
    'Write complete sentences in short paragraphs. Use short headings and numbered steps for longer explanations. Never use Markdown tables, pipe-separated rows, raw LaTeX commands, or long unbroken lines. Put equations on their own lines using simple readable notation. End with one brief, relevant closing sentence.',
    context ? `Saved question context:\n${context.slice(0, 10000)}` : '',
  ].filter(Boolean).join('\n');
  const contents = messages.map((message) => ({ role: message.role === 'assistant' ? 'model' : 'user', parts: [{ text: message.content }] }));
  let response;
  try {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig: { temperature: 0.35, maxOutputTokens: 1400 } }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') throw new AppError(504, 'Gemini study tutor timed out.', 'TUTOR_TIMEOUT');
    throw new AppError(502, `Gemini tutor network error: ${safeErrorMessage(error)}`, 'TUTOR_NETWORK_ERROR');
  }
  if (!response.ok) {
    const details = await response.json().catch(() => ({}));
    if ([401, 403].includes(response.status)) throw new AppError(503, 'Gemini rejected the configured tutor credential.', 'GEMINI_CONFIGURATION_ERROR');
    if (response.status === 429) throw new AppError(503, 'Gemini study tutor is temporarily busy.', 'TUTOR_PROVIDER_LIMIT');
    throw new AppError(502, safeErrorMessage(details.error?.message || 'Gemini could not answer this doubt.'), 'TUTOR_REQUEST_FAILED');
  }
  const payload = await response.json();
  const answer = payload.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim();
  if (!answer) throw new AppError(502, 'Gemini returned an empty study tutor answer.', 'TUTOR_EMPTY_RESPONSE');
  return { answer, provider: 'gemini', model: env.GEMINI_MODEL };
}

module.exports = { analyzeImageWithGemini, answerStudyDoubtWithGemini };
