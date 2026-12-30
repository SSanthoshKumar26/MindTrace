const crypto = require('crypto');
const { env } = require('../config/env');
const { AiUsage } = require('../models/AiUsage');
const { AppError } = require('../utils/AppError');
const { analyzeImageWithGroq, solveQuestion, answerStudyDoubt } = require('./groqService');
const { analyzeImageWithGemini, answerStudyDoubtWithGemini } = require('./geminiService');
const { safeErrorMessage } = require('./visionSchema');

/**
 * Safely log AI usage without ever deducting quota/units on failed calls.
 */
async function recordAiUsage({ userId, operation, provider, tier, model, durationMs, status, errorCode = '' }) {
  if (!userId) return;
  try {
    await AiUsage.create({
      userId,
      operation,
      provider,
      tier,
      model,
      durationMs,
      errorCode: errorCode || undefined,
      units: status === 'success' ? 1 : 0,
      status,
    });
  } catch (err) {
    console.warn('[ai-usage-log]', safeErrorMessage(err));
  }
}

/**
 * Ordered multimodal AI pipeline: primary Groq key with retry, second Groq key,
 * third Groq key, then Gemini Vision.
 *
 * Text-only requests (no image uploaded) go through Groq text model, falling back to Gemini if needed.
 * Note: An incorrect student answer is a valid result and NEVER triggers Tier 2 or Tier 3.
 */
async function runThreeTierAnalysis({
  imageBase64 = '',
  images = [],
  mimeType = 'image/jpeg',
  questionText = '',
  studentAnswer = '',
  explanationLanguage = 'English',
  syllabus = [],
  userId = null,
}) {
  const requestId = crypto.randomUUID().slice(0, 8);
  const pipelineStart = Date.now();
  const attempts = [];
  const imageInputs = images.length ? images : imageBase64 ? [{ imageBase64, mimeType }] : [];
  const hasImage = imageInputs.length > 0;

  const runAttempt = async ({ tier, provider, model, operation, execute }) => {
    const t0 = Date.now();
    try {
      const result = await execute();
      const durationMs = Date.now() - t0;
      const entry = {
        requestId,
        tier,
        provider,
        model,
        durationMs,
        status: 'success',
        answerAssessment: result.answerAssessment,
      };
      attempts.push(entry);
      console.info('[mindtrace-ai]', JSON.stringify(entry));
      await recordAiUsage({ userId, operation, provider, tier, model, durationMs, status: 'success' });
      return { result, provider, tier, model, durationMs };
    } catch (error) {
      const durationMs = Date.now() - t0;
      const safeError = safeErrorMessage(error);
      const code = error.code || 'AI_ERROR';
      const entry = {
        requestId,
        tier,
        provider,
        model,
        durationMs,
        status: 'error',
        errorCode: code,
        error: safeError,
      };
      attempts.push(entry);
      console.warn('[mindtrace-ai]', JSON.stringify(entry));
      await recordAiUsage({ userId, operation, provider, tier, model, durationMs, status: 'error', errorCode: code });
      return { error, safeError, code, durationMs };
    }
  };

  if (hasImage) {
    const primaryModel = env.GROQ_VISION_MODEL;
    const geminiModel = env.GEMINI_MODEL;
    const groqKeys = [env.GROQ_API_KEY, env.GROQ_API_KEY_2, env.GROQ_API_KEY_3];
    let lastReason = '';

    // Strict order: primary key (initial attempt plus one retry), key 2, key 3.
    for (let keyIndex = 0; keyIndex < groqKeys.length; keyIndex += 1) {
      const apiKey = groqKeys[keyIndex];
      if (!apiKey) continue;
      const label = keyIndex === 0 ? 'primary' : `key_${keyIndex + 1}`;
      const tries = keyIndex === 0 ? 2 : 1;
      for (let tryIndex = 0; tryIndex < tries; tryIndex += 1) {
        const tier = `groq_vision_${label}${tryIndex ? '_retry' : ''}`;
        const attempt = await runAttempt({
          tier,
          provider: 'groq',
          model: primaryModel,
          operation: 'image_analysis',
          execute: () => analyzeImageWithGroq({
            imageBase64,
            images: imageInputs,
            mimeType,
            text: questionText,
            studentAnswer,
            explanationLanguage,
            syllabus,
            model: primaryModel,
            apiKey,
            retryMode: tryIndex > 0,
          }),
        });
        if (attempt.result) {
          return {
            ...attempt.result,
            provider: attempt.provider,
            tier: attempt.tier,
            model: attempt.model,
            fallbackReason: lastReason,
            attempts,
            analysisDurationMs: Date.now() - pipelineStart,
          };
        }
        lastReason += `${lastReason ? ' | ' : ''}${tier} failed: ${attempt.safeError}`;
        if (['GROQ_NOT_CONFIGURED', 'GROQ_CONFIGURATION_ERROR'].includes(attempt.code)) break;
      }
    }

    // Gemini runs only after all configured Groq keys have failed.
    const t3 = await runAttempt({
      tier: 'gemini_vision_fallback',
      provider: 'gemini',
      model: geminiModel,
      operation: 'image_analysis',
      execute: () => analyzeImageWithGemini({
        imageBase64,
        images: imageInputs,
        mimeType,
        text: questionText,
        studentAnswer,
        explanationLanguage,
        syllabus,
        model: geminiModel,
      }),
    });
    if (t3.result) {
      return {
        ...t3.result,
        provider: t3.provider,
        tier: t3.tier,
        model: t3.model,
        fallbackReason: lastReason,
        attempts,
        analysisDurationMs: Date.now() - pipelineStart,
      };
    }

    throw new AppError(
      502,
      `All AI vision tiers failed to analyze the image. Please try a clearer photo or retry shortly.`,
      'AI_ALL_TIERS_FAILED',
      { attempts: attempts.map(({ tier, provider, model, status, durationMs, errorCode }) => ({ tier, provider, model, status, durationMs, errorCode })) }
    );
  }

  // Typed text-only path (no image uploaded)
  const groqTextModel = env.GROQ_MODEL;
  const tText = await runAttempt({
    tier: 'groq_text_primary',
    provider: 'groq',
    model: groqTextModel,
    operation: 'mistake_analysis',
    execute: () =>
      solveQuestion({
        extraction: { questionText, options: [], equations: [], diagramDescription: '', visibleStudentAnswer: studentAnswer },
        studentAnswer,
        explanationLanguage,
        syllabus,
        model: groqTextModel,
      }),
  });
  if (tText.result) {
    return {
      ...tText.result,
      provider: tText.provider,
      tier: tText.tier,
      model: tText.model,
      fallbackReason: '',
      attempts,
      analysisDurationMs: Date.now() - pipelineStart,
    };
  }

  const tGeminiText = await runAttempt({
    tier: 'gemini_text_fallback',
    provider: 'gemini',
    model: env.GEMINI_MODEL,
    operation: 'mistake_analysis',
    execute: () =>
      analyzeImageWithGemini({
        imageBase64: '',
        text: questionText,
        studentAnswer,
        explanationLanguage,
        syllabus,
        model: env.GEMINI_MODEL,
      }),
  });
  if (tGeminiText.result) {
    return {
      ...tGeminiText.result,
      provider: tGeminiText.provider,
      tier: tGeminiText.tier,
      model: tGeminiText.model,
      fallbackReason: `Groq text failed: ${tText.safeError}`,
      attempts,
      analysisDurationMs: Date.now() - pipelineStart,
    };
  }

  throw new AppError(502, 'AI analysis could not be completed. Please retry shortly.', 'AI_ALL_TIERS_FAILED');
}

async function answerStudyDoubtWithFallback({ userId, messages, mode, explanationLanguage, context = '' }) {
  if (!Array.isArray(messages) || !messages.length || messages.length > 16) throw new AppError(422, 'Send between 1 and 16 conversation turns.', 'INVALID_TUTOR_MESSAGES');
  if (!['explain', 'hint', 'solve', 'check'].includes(mode) || !['English', 'Hinglish'].includes(explanationLanguage)) throw new AppError(422, 'Tutor mode or language is invalid.', 'INVALID_TUTOR_MODE');
  for (const message of messages) if (!message || !['user', 'assistant'].includes(message.role) || typeof message.content !== 'string' || !message.content.trim() || message.content.length > 6000) throw new AppError(422, 'Tutor messages must contain short user/assistant text.', 'INVALID_TUTOR_MESSAGES');
  const models = [
    ...[env.GROQ_API_KEY, env.GROQ_API_KEY_2, env.GROQ_API_KEY_3].filter(Boolean).map((apiKey, index) => ({ provider: 'groq', tier: `groq_tutor_${index + 1}`, model: env.GROQ_MODEL, run: () => answerStudyDoubt({ messages, mode, explanationLanguage, context, apiKey, model: env.GROQ_MODEL }) })),
    ...(env.GEMINI_API_KEY ? [{ provider: 'gemini', tier: 'gemini_tutor_fallback', model: env.GEMINI_MODEL, run: () => answerStudyDoubtWithGemini({ messages, mode, explanationLanguage, context }) }] : []),
  ];
  let lastError = null;
  for (const provider of models) {
    const startedAt = Date.now();
    try {
      const result = await provider.run();
      await recordAiUsage({ userId, operation: 'tutor_doubt', provider: provider.provider, tier: provider.tier, model: result.model, durationMs: Date.now() - startedAt, status: 'success' });
      return result;
    } catch (error) {
      lastError = error;
      await recordAiUsage({ userId, operation: 'tutor_doubt', provider: provider.provider, tier: provider.tier, model: provider.model, durationMs: Date.now() - startedAt, status: 'error', errorCode: error.code || 'TUTOR_ERROR' });
      if (error.status === 422) throw error;
    }
  }
  if (lastError) throw lastError;
  throw new AppError(503, 'The study tutor is unavailable until a Groq or Gemini API key is configured.', 'TUTOR_NOT_CONFIGURED');
}

module.exports = { runThreeTierAnalysis, answerStudyDoubtWithFallback };

