const mongoose = require('mongoose');
const { User } = require('../models/User');
const { Syllabus } = require('../models/Syllabus');
const { Mistake } = require('../models/Mistake');
const { ParentStudent } = require('../models/ParentStudent');
const { Consent } = require('../models/Consent');
const { Exam } = require('../models/Exam');
const { Question } = require('../models/Question');
const { MarkingRubric } = require('../models/MarkingRubric');
const { ExplanationCache } = require('../models/ExplanationCache');
const { parseCsv, normalizeRow, detectMapping, uniqueRows, DEMO_ROWS } = require('../services/erpAdapters/normalize');
const { AiUsage } = require('../models/AiUsage');
const { AiDailyQuota } = require('../models/AiDailyQuota');
const { RevisionSession } = require('../models/RevisionSession');
const { TutorConversation } = require('../models/TutorConversation');
const { PlatformConfig } = require('../models/PlatformConfig');
const { StudyTask } = require('../models/StudyTask');
const { Subscription } = require('../models/Subscription');
const { AdminActivity } = require('../models/AdminActivity');
const { Notification } = require('../models/Notification');
const { runThreeTierAnalysis, answerStudyDoubtWithFallback } = require('../services/aiPipeline');
const { env } = require('../config/env');
const { AppError } = require('../utils/AppError');

const categories = ['concept_gap', 'silly_mistake', 'forgot_formula', 'ran_out_of_time'];
const fail = (status, message, code = 'INVALID_REQUEST') => { throw new AppError(status, message, code); };
const oid = (value) => mongoose.isValidObjectId(value);
async function notify(userId, type, title, body, link) { try { await Notification.create({ userId, type, title, body, link }); } catch (error) { console.warn('[notification-write]', error.message); } }
const pageArgs = (req) => ({ page: Math.max(1, Number(req.query.page) || 1), limit: Math.min(100, Math.max(1, Number(req.query.limit) || 25)) });
const paginated = (items, total, page, limit) => ({ data: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
async function currentDailyLimit() {
  const config = await PlatformConfig.findOne({ key: 'usage_limits' }).lean();
  return config?.dailyAiLimit || env.DAILY_AI_LIMIT;
}
async function logAdminActivity(req, action, targetType, targetId, summary) {
  await AdminActivity.create({ actorId: req.user.id, action, targetType, targetId, summary });
}

async function ownMistake(req) {
  if (!oid(req.params.id)) fail(404, 'Mistake not found.', 'NOT_FOUND');
  const item = await Mistake.findOne({ _id: req.params.id, studentId: req.user.id });
  if (!item) fail(404, 'Mistake not found.', 'NOT_FOUND');
  return item;
}

exports.getStudentProfile = (req, res) => res.json({ data: req.user.toSafeObject() });
exports.updateStudentProfile = async (req, res) => {
  const allowed = ['grade', 'board', 'targetExams', 'examDate'];
  const input = req.body?.studentAcademic;
  if (!input || typeof input !== 'object' || Object.keys(input).some((key) => !allowed.includes(key))) fail(422, 'Provide only grade, board, targetExams, or examDate in studentAcademic.');
  if (input.grade != null && (!Number.isInteger(input.grade) || input.grade < 9 || input.grade > 12)) fail(422, 'grade must be an integer from 9 to 12.');
  if (input.targetExams != null && (!Array.isArray(input.targetExams) || input.targetExams.length > 12 || input.targetExams.some((x) => typeof x !== 'string'))) fail(422, 'targetExams must be an array of strings.');
  if (input.examDate != null && Number.isNaN(Date.parse(input.examDate))) fail(422, 'examDate must be a valid date.');
  for (const [key, value] of Object.entries(input)) req.user.set(`studentAcademic.${key}`, value);
  await req.user.save();
  res.json({ data: req.user.toSafeObject() });
};

exports.listSyllabus = async (req, res) => {
  const isAdmin = ['school_admin', 'platform_admin'].includes(req.user.role);
  const filter = isAdmin ? {} : { active: true };
  if (!isAdmin && (!req.user.studentAcademic?.grade || !req.user.studentAcademic?.board)) return res.json({ data: [] });
  if (!isAdmin) {
    filter.classLevel = req.user.studentAcademic.grade;
    filter.board = req.user.studentAcademic.board;
  }
  if (isAdmin && req.query.active !== undefined) filter.active = req.query.active === 'true';
  for (const key of ['classLevel', 'board', 'subject']) if (req.query[key]) filter[key] = key === 'classLevel' ? Number(req.query[key]) : String(req.query[key]);
  if (!isAdmin) {
    filter.classLevel = req.user.studentAcademic.grade;
    filter.board = req.user.studentAcademic.board;
  }
  const data = await Syllabus.find(filter).sort({ subject: 1, order: 1, chapter: 1 }).lean();
  res.json({ data });
};
exports.studentQuestions = async (req, res) => {
  const filter = { active: true };
  for (const key of ['subject', 'chapter', 'board']) if (req.query[key]) filter[key] = String(req.query[key]);
  if (req.query.classLevel) filter.classLevel = Number(req.query.classLevel);
  if (req.query.marks && Number.isInteger(Number(req.query.marks))) filter.marks = Number(req.query.marks);
  const { page, limit } = pageArgs(req);
  const [data, total] = await Promise.all([Question.find(filter).select('-answer').sort({ subject: 1, chapter: 1 }).skip((page - 1) * limit).limit(limit).lean(), Question.countDocuments(filter)]);
  res.json(paginated(data, total, page, limit));
};

exports.evaluateWrittenAnswer = async (req, res) => {
  const { rubricId, answer } = req.body || {};
  if (!oid(rubricId) || typeof answer !== 'string' || !answer.trim() || answer.length > 12000) fail(422, 'Choose a rubric and provide an answer up to 12,000 characters.');
  const rubric = await MarkingRubric.findOne({ _id: rubricId, active: true }).lean();
  if (!rubric) fail(404, 'That marking rubric is unavailable.', 'RUBRIC_NOT_FOUND');
  const normalized = answer.toLocaleLowerCase();
  const criteria = rubric.criteria.map((criterion) => {
    const matchedKeywords = criterion.keywords.filter((keyword) => keyword && normalized.includes(keyword.toLocaleLowerCase()));
    const earned = criterion.keywords.length ? Math.round(criterion.marks * matchedKeywords.length / criterion.keywords.length * 100) / 100 : 0;
    return { label: criterion.label, possibleMarks: criterion.marks, earnedMarks: earned, matchedKeywords, missingKeywords: criterion.keywords.filter((keyword) => !matchedKeywords.includes(keyword)) };
  });
  const earnedMarks = criteria.reduce((sum, criterion) => sum + criterion.earnedMarks, 0);
  res.json({ data: { rubric: { id: rubric._id, subject: rubric.subject, chapter: rubric.chapter, totalMarks: rubric.totalMarks }, earnedMarks: Math.min(earnedMarks, rubric.totalMarks), totalMarks: rubric.totalMarks, criteria, feedback: criteria.filter((criterion) => criterion.missingKeywords.length).map((criterion) => `${criterion.label}: review ${criterion.missingKeywords.join(', ')}.`) } });
};
exports.studentRubrics = async (req, res) => {
  const filter = { active: true };
  if (req.user.studentAcademic?.grade) filter.classLevel = req.user.studentAcademic.grade;
  if (req.user.studentAcademic?.board) filter.board = req.user.studentAcademic.board;
  res.json({ data: await MarkingRubric.find(filter).select('board classLevel subject chapter question totalMarks criteria').sort({ subject: 1, chapter: 1 }).lean() });
};

exports.listMistakes = async (req, res) => {
  const { page, limit } = pageArgs(req); const filter = { studentId: req.user.id };
  if (req.query.status && ['open', 'resolved'].includes(req.query.status)) filter.status = req.query.status;
  if (req.query.category && categories.includes(req.query.category)) filter.category = req.query.category;
  const [data, total] = await Promise.all([Mistake.find(filter).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), Mistake.countDocuments(filter)]);
  res.json(paginated(data, total, page, limit));
};

async function syllabusForStudent(user) {
  if (!user.studentAcademic?.grade || !user.studentAcademic?.board) return [];
  const filter = { active: true };
  if (user.studentAcademic?.grade) filter.classLevel = user.studentAcademic.grade;
  if (user.studentAcademic?.board) filter.board = user.studentAcademic.board;
  return Syllabus.find(filter).select('_id classLevel board subject chapter topics').sort({ subject: 1, order: 1, chapter: 1 }).lean();
}

function utcDayBounds(now = new Date()) {
  const dayKey = now.toISOString().slice(0, 10);
  return { dayKey, since: new Date(`${dayKey}T00:00:00.000Z`), until: new Date(`${dayKey}T00:00:00.000Z`).getTime() + 86400000 };
}

async function reserveImageScan(userId) {
  const { dayKey, since, until } = utcDayBounds();
  const existing = await AiDailyQuota.findOne({ userId, dayKey });
  if (!existing) {
    const previousSuccessfulScans = await AiUsage.countDocuments({ userId, operation: 'image_analysis', status: 'success', units: { $gt: 0 }, createdAt: { $gte: since, $lt: new Date(until) } });
    try { await AiDailyQuota.create({ userId, dayKey, used: Math.min(5, previousSuccessfulScans) }); }
    catch (error) { if (error.code !== 11000) throw error; }
  }
  const reserved = await AiDailyQuota.findOneAndUpdate({ userId, dayKey, used: { $lt: 5 } }, { $inc: { used: 1 } }, { returnDocument: 'after' });
  if (!reserved) fail(429, 'You have used all five image analyses for today. Try again after the daily reset.', 'DAILY_IMAGE_LIMIT');
  return { dayKey };
}

async function releaseImageScan(userId, dayKey) {
  await AiDailyQuota.updateOne({ userId, dayKey, used: { $gt: 0 } }, { $inc: { used: -1 } });
}

function validateImagePayload(imageBase64, mimeType) {
  if (typeof imageBase64 !== 'string' || imageBase64.length > 7_000_000 || !/^image\/(jpeg|png|webp)$/.test(mimeType) || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(imageBase64) || Buffer.from(imageBase64, 'base64').length > 5 * 1024 * 1024) {
    fail(422, 'Provide valid JPEG, PNG, or WebP image data up to 5 MB.', 'INVALID_IMAGE');
  }
}

function validateImageInputs(body) {
  const images = Array.isArray(body.images) ? body.images : body.imageBase64 ? [{ imageBase64: body.imageBase64, mimeType: body.mimeType || 'image/jpeg' }] : [];
  if (images.length > 3) fail(422, 'Analyze up to three images or selected PDF pages at a time.', 'TOO_MANY_IMAGES');
  for (const image of images) validateImagePayload(image.imageBase64, image.mimeType || 'image/jpeg');
  return images.map((image) => ({ imageBase64: image.imageBase64, mimeType: image.mimeType || 'image/jpeg', name: String(image.name || '').slice(0, 240) }));
}

async function runMistakeAnalysis(_req, { imageBase64, images: rawImages, mimeType = 'image/jpeg', questionText = '', studentAnswer = '', correctAnswer = '', explanationLanguage = 'English' }) {
  if (typeof questionText !== 'string' || questionText.length > 12000 || typeof studentAnswer !== 'string' || studentAnswer.length > 12000 || typeof correctAnswer !== 'string' || correctAnswer.length > 12000) fail(422, 'Question and answer fields must be 12000 characters or fewer.');
  const images = rawImages ? validateImageInputs({ images: rawImages }) : imageBase64 ? validateImageInputs({ imageBase64, mimeType }) : [];
  if (!images.length && !questionText.trim()) fail(422, 'Provide an image or question text to analyze.');
  if (!['English', 'Hinglish'].includes(explanationLanguage)) fail(422, 'explanationLanguage must be English or Hinglish.');
  const syllabus = await syllabusForStudent(_req.user);
  const cacheable = !rawImages?.length && !imageBase64 && !studentAnswer.trim() && !correctAnswer.trim() && questionText.trim();
  const cacheKey = cacheable ? require('crypto').createHash('sha256').update(JSON.stringify({ grade: _req.user.studentAcademic?.grade, board: _req.user.studentAcademic?.board, language: explanationLanguage, question: questionText.trim().toLocaleLowerCase(), syllabus: syllabus.map((item) => item._id) })).digest('hex') : '';
  if (cacheKey) {
    const cached = await ExplanationCache.findOne({ key: cacheKey, expiresAt: { $gt: new Date() } }).lean();
    if (cached) return { ...cached.result, cached: true };
  }
  const quota = images.length ? await reserveImageScan(_req.user.id) : null;
  let result;
  try {
    result = await runThreeTierAnalysis({
      imageBase64: imageBase64 || '',
      images,
      mimeType,
      questionText,
      studentAnswer,
      explanationLanguage,
      syllabus,
      userId: _req.user.id,
    });
  } catch (error) {
    if (quota) await releaseImageScan(_req.user.id, quota.dayKey);
    throw error;
  }
  const matched = syllabus.find((chapter) => String(chapter._id) === String(result.syllabusId)) || null;
  if (cacheKey) ExplanationCache.updateOne({ key: cacheKey }, { $set: { result: { questionText: result.questionText, questions: result.questions, subject: result.subject, chapter: result.chapter, options: result.options, equations: result.equations, diagramDescription: result.diagramDescription, uncertaintyFlags: result.uncertaintyFlags, mistakeTypes: result.mistakeTypes, correctAnswer: result.correctAnswer, answerAssessment: result.answerAssessment, stepByStepSolution: result.stepByStepSolution, conceptExplanation: result.conceptExplanation, diagnosis: result.diagnosis, explanation: result.explanation, syllabusId: matched?._id || null, provider: result.provider, tier: result.tier }, expiresAt: new Date(Date.now() + 7 * 86400000) } }, { upsert: true }).catch((error) => console.warn('[explanation-cache]', error.message));
  return {
    questionText: result.questionText,
    questions: result.questions || [{ questionText: result.questionText, studentAnswer: result.studentAnswer, answerAssessment: result.answerAssessment, correctAnswer: result.correctAnswer, stepByStepSolution: result.stepByStepSolution, conceptExplanation: result.conceptExplanation, diagnosis: result.diagnosis, mistakeTypes: result.mistakeTypes }],
    options: result.options,
    equations: result.equations,
    diagramDescription: result.diagramDescription,
    uncertaintyFlags: result.uncertaintyFlags,
    mistakeTypes: result.mistakeTypes || [],
    studentAnswer: studentAnswer || result.visibleStudentAnswer || '',
    subject: matched?.subject || result.subject || '',
    chapter: matched?.chapter || '',
    syllabusId: matched?._id || null,
    syllabusMatched: Boolean(matched),
    correctAnswer: result.correctAnswer || '',
    explanation: result.conceptExplanation || '',
    conceptExplanation: result.conceptExplanation || '',
    stepByStepSolution: result.stepByStepSolution || '',
    diagnosis: result.diagnosis || '',
    answerAssessment: result.answerAssessment || 'Unclear',
    extractionStatus: result.provider,
    solutionStatus: result.provider,
    provider: result.provider,
    model: result.model,
    tier: result.tier,
    attempts: (result.attempts || []).map(({ tier, provider, model, durationMs, status, errorCode }) => ({
      tier,
      provider,
      model,
      durationMs,
      status,
      ...(errorCode ? { errorCode } : {}),
    })),
    analysisDurationMs: result.analysisDurationMs,
    fallbackReason: result.fallbackReason || '',
    pipelineWarnings: [],
    explanationLanguage,
  };
}

exports.analyzeMistake = async (req, res) => {
  const data = await runMistakeAnalysis(req, req.body || {});
  const { dayKey, since, until } = utcDayBounds();
  const [quota, historical] = await Promise.all([
    AiDailyQuota.findOne({ userId: req.user.id, dayKey }).lean(),
    AiUsage.countDocuments({ userId: req.user.id, operation: 'image_analysis', status: 'success', units: { $gt: 0 }, createdAt: { $gte: since, $lt: new Date(until) } }),
  ]);
  const used = Math.max(quota?.used || 0, historical);
  data.imageScans = { used, limit: 5, remaining: Math.max(0, 5 - used), unlimited: false };
  res.json({ data });
};

exports.aiImageUsage = async (req, res) => {
  const { dayKey, since, until } = utcDayBounds();
  const [quota, historical] = await Promise.all([
    AiDailyQuota.findOne({ userId: req.user.id, dayKey }).lean(),
    AiUsage.countDocuments({ userId: req.user.id, operation: 'image_analysis', status: 'success', units: { $gt: 0 }, createdAt: { $gte: since, $lt: new Date(until) } }),
  ]);
  const used = Math.max(quota?.used || 0, historical);
  res.json({ data: { used, limit: 5, remaining: Math.max(0, 5 - used), unlimited: false, dayKey } });
};

exports.createMistake = async (req, res) => {
  const body = req.body || {};
  if (body.idempotencyKey != null && (typeof body.idempotencyKey !== 'string' || body.idempotencyKey.length > 100)) fail(422, 'idempotencyKey is invalid.');
  if (body.idempotencyKey) {
    const existing = await Mistake.findOne({ studentId: req.user.id, idempotencyKey: body.idempotencyKey });
    if (existing) { const data = existing.toObject(); if (data.image) delete data.image.data; if (data.sources) data.sources = data.sources.map(({ data: _data, ...source }) => source); return res.status(200).json({ data }); }
  }
  const sourceImages = validateImageInputs(body);
  if (body.questionText != null && (typeof body.questionText !== 'string' || body.questionText.length > 12000)) fail(422, 'questionText must be 12000 characters or fewer.');
  for (const field of ['studentAnswer', 'correctAnswer', 'diagnosis', 'explanation', 'stepByStepSolution', 'conceptExplanation', 'diagramDescription']) if (body[field] != null && (typeof body[field] !== 'string' || body[field].length > (field === 'diagramDescription' ? 4000 : 12000))) fail(422, `${field} has an invalid length or type.`);
  for (const field of ['options', 'equations', 'uncertaintyFlags']) if (body[field] != null && (!Array.isArray(body[field]) || body[field].length > 30 || body[field].some((value) => typeof value !== 'string' || value.length > 1000))) fail(422, `${field} must be an array of up to 30 short strings.`);
  if (body.explanationLanguage != null && !['English', 'Hinglish'].includes(body.explanationLanguage)) fail(422, 'explanationLanguage must be English or Hinglish.');
  let analyzed = {};
  if (body.analyzeWithAi) {
    analyzed = await runMistakeAnalysis(req, { images: sourceImages, questionText: body.questionText || '', studentAnswer: body.studentAnswer || '', correctAnswer: body.correctAnswer || '', explanationLanguage: body.explanationLanguage || 'English' });
  }
  const questionText = String(body.questionText || analyzed.questionText || '').trim();
  const subject = String(body.subject || analyzed.subject || '').trim();
  const chapter = String(body.chapter || analyzed.chapter || '').trim();
  if (!subject || !chapter || !questionText) fail(422, 'A question, subject, and official syllabus chapter are required.');
  if (!String(body.correctAnswer || analyzed.correctAnswer || '').trim() || !String(body.explanation || analyzed.explanation || '').trim() || !String(body.diagnosis || analyzed.diagnosis || '').trim()) fail(422, 'Review the AI answer, explanation, and diagnosis before saving.');
  if (!categories.includes(body.category)) fail(422, 'Choose one of the supported mistake categories.');
  const syllabusOptions = await syllabusForStudent(req.user);
  const syllabus = body.syllabusId && oid(body.syllabusId)
    ? syllabusOptions.find((item) => String(item._id) === String(body.syllabusId))
    : syllabusOptions.find((item) => item.subject.toLowerCase() === subject.toLowerCase() && item.chapter.toLowerCase() === chapter.toLowerCase());
  const manualChapterEntry = body.manualChapterEntry === true && !body.syllabusId;
  if (syllabusOptions.length && !syllabus && !manualChapterEntry) {
    fail(422, 'Choose a subject and chapter from your active official syllabus before saving this mistake.', 'SYLLABUS_CHAPTER_INVALID');
  }
  const item = await Mistake.createIdempotently({ studentId: req.user.id, idempotencyKey: body.idempotencyKey || undefined, syllabusId: syllabus?._id || null, subject: syllabus?.subject || subject, chapter: syllabus?.chapter || chapter, topic: String(body.topic || '').slice(0, 160), questionText, options: body.options || analyzed.options || [], equations: body.equations || analyzed.equations || [], diagramDescription: body.diagramDescription || analyzed.diagramDescription || '', uncertaintyFlags: body.uncertaintyFlags || analyzed.uncertaintyFlags || [], mistakeTypes: Array.isArray(body.mistakeTypes) ? body.mistakeTypes.slice(0, 10) : analyzed.mistakeTypes || [], studentAnswer: body.studentAnswer || analyzed.studentAnswer || '', correctAnswer: body.correctAnswer || analyzed.correctAnswer || '', answerAssessment: body.answerAssessment || analyzed.answerAssessment || 'Unclear', stepByStepSolution: body.stepByStepSolution || analyzed.stepByStepSolution || '', conceptExplanation: body.conceptExplanation || body.explanation || analyzed.conceptExplanation || '', diagnosis: body.diagnosis || analyzed.diagnosis || '', explanation: body.explanation || analyzed.explanation || '', explanationLanguage: body.explanationLanguage === 'Hinglish' ? 'Hinglish' : 'English', source: String(body.source || '').slice(0, 200), category: body.category, imageUrl: body.imageUrl || '', sources: sourceImages.map((image) => ({ name: image.name, data: image.imageBase64, mimeType: image.mimeType })) });
  if (item.$locals.idempotentReplay) { const data = item.toObject(); if (data.image) delete data.image.data; if (data.sources) data.sources = data.sources.map(({ data: _data, ...source }) => source); return res.status(200).json({ data }); }
  await notify(req.user.id, 'revision', 'Mistake added to Today’s Fix', `${item.chapter} is ready for a future reattempt.`, '/app/revision/today');
  const data = item.toObject(); if (data.image) delete data.image.data;
  res.status(201).json({ data });
};

exports.updateMistake = async (req, res) => {
  const item = await ownMistake(req); const allowed = ['subject', 'chapter', 'topic', 'questionText', 'studentAnswer', 'correctAnswer', 'stepByStepSolution', 'conceptExplanation', 'diagnosis', 'explanation', 'category', 'status'];
  for (const key of Object.keys(req.body || {})) if (!allowed.includes(key)) fail(422, `Cannot update ${key}.`);
  if (req.body.category && !categories.includes(req.body.category)) fail(422, 'Unknown mistake category.');
  Object.assign(item, req.body); await item.save(); res.json({ data: item });
};
exports.mistakeSources = async (req, res) => {
  if (!oid(req.params.id)) fail(404, 'Mistake not found.', 'NOT_FOUND');
  const item = await Mistake.findOne({ _id: req.params.id, studentId: req.user.id }).select('+sources.data +image.data').lean();
  if (!item) fail(404, 'Mistake not found.', 'NOT_FOUND');
  const sources = (item.sources || []).filter((source) => source.data).map(({ name, data, mimeType }) => ({ name, data, mimeType }));
  if (!sources.length && item.image?.data) sources.push({ name: item.source || 'Uploaded source', data: item.image.data, mimeType: item.image.mimeType });
  res.json({ data: sources });
};
exports.deleteMistake = async (req, res) => { const item = await ownMistake(req); await item.deleteOne(); res.json({ data: { deleted: true } }); };

exports.dailyRevision = async (req, res) => {
  const data = await Mistake.find({ studentId: req.user.id, status: 'open', nextReviewAt: { $lte: new Date() } }).sort({ nextReviewAt: 1, updatedAt: 1 }).limit(5).lean();
  res.json({ data, count: data.length });
};
exports.startRevisionSession = async (req, res) => {
  const { mistakeIds, idempotencyKey } = req.body || {};
  if (!Array.isArray(mistakeIds) || mistakeIds.length < 1 || mistakeIds.length > 5 || mistakeIds.some((id) => !oid(id)) || typeof idempotencyKey !== 'string' || !idempotencyKey || idempotencyKey.length > 180) fail(422, 'A session needs 1–5 valid due mistakes and an idempotency key.');
  const uniqueIds = [...new Set(mistakeIds.map(String))];
  if (uniqueIds.length !== mistakeIds.length) fail(422, 'A revision session cannot contain duplicate mistakes.');
  const requestedIds = [...uniqueIds].sort();
  const matchesRequestedQueue = (session) => {
    const storedIds = session.mistakeIds.map(String).sort();
    return storedIds.length === requestedIds.length && storedIds.every((id, index) => id === requestedIds[index]);
  };
  let session = await RevisionSession.findOne({ studentId: req.user.id, idempotencyKey });
  if (session) {
    if (!matchesRequestedQueue(session)) fail(409, 'This session key is already attached to a different revision queue.', 'SESSION_KEY_REUSED');
    return res.status(200).json({ data: session });
  }
  const dueCount = await Mistake.countDocuments({ studentId: req.user.id, _id: { $in: uniqueIds }, status: 'open', nextReviewAt: { $lte: new Date() } });
  if (dueCount !== uniqueIds.length) fail(422, 'The revision queue changed. Reload Today’s Fix and start the current due set.');
  try { session = await RevisionSession.create({ studentId: req.user.id, idempotencyKey, mistakeIds: uniqueIds }); }
  catch (error) {
    if (error.code !== 11000) throw error;
    session = await RevisionSession.findOne({ studentId: req.user.id, idempotencyKey });
    if (!session) throw error;
    if (!matchesRequestedQueue(session)) fail(409, 'This session key is already attached to a different revision queue.', 'SESSION_KEY_REUSED');
    return res.status(200).json({ data: session });
  }
  res.status(201).json({ data: session });
};
exports.attemptRevision = async (req, res) => {
  const item = await ownMistake(req); const answer = String(req.body?.answer || '').trim();
  if (!answer || typeof req.body?.correct !== 'boolean') fail(422, 'answer and boolean correct are required.');
  const sessionId = req.body?.sessionId;
  let session = null;
  if (sessionId) {
    if (!oid(sessionId)) fail(404, 'Revision session not found.', 'NOT_FOUND');
    session = await RevisionSession.findOne({ _id: sessionId, studentId: req.user.id, mistakeIds: item._id });
    if (!session) fail(404, 'Revision session not found.', 'NOT_FOUND');
    const priorResult = session.results.find((result) => String(result.mistakeId) === String(item._id));
    if (priorResult) {
      const priorAttempt = item.attempts.id(priorResult.attemptId);
      res.status(200).json({ data: { mistake: item, mastery: await chapterMastery(req.user.id), schedule: { intervalDays: item.intervalDays, nextReviewDate: item.nextReviewAt.toISOString().slice(0, 10), status: item.status }, attempt: priorAttempt, session } });
      return;
    }
  }
  const confidence = Math.min(5, Math.max(1, Number(req.body.confidence) || 3));
  const difficulty = Math.min(5, Math.max(1, Number(req.body.difficulty) || 3));
  const priorInterval = Math.max(1, Number(item.intervalDays) || 1);
  const intervalDays = req.body.correct ? Math.min(30, Math.max(2, Math.round(priorInterval * 2.1 * (0.75 + confidence * 0.18) * (1.28 - difficulty * 0.12)))) : 1;
  const nextReviewAt = new Date(Date.now() + intervalDays * 86400000);
  item.attempts.push({ answer, correct: req.body.correct, confidence, difficulty });
  item.status = req.body.correct && confidence >= 4 && intervalDays >= 5 ? 'resolved' : 'open';
  item.nextReviewAt = nextReviewAt;
  item.intervalDays = intervalDays;
  await item.save();
  if (session) {
    session.results.push({ mistakeId: item._id, attemptId: item.attempts[item.attempts.length - 1]._id, correct: req.body.correct });
    if (session.results.length >= session.mistakeIds.length) { session.status = 'completed'; session.completedAt = new Date(); }
    await session.save();
    if (session.status === 'completed') await notify(req.user.id, 'revision', 'Today’s Fix session completed', `${session.results.filter((result) => result.correct).length} of ${session.results.length} reattempts correct.`, '/app/revision/history');
  }
  await notify(req.user.id, 'revision', req.body.correct ? 'Reattempt recorded' : 'Mistake scheduled for another try', `${item.chapter}: next review in ${intervalDays} day(s).`, '/app/revision/today');
  res.status(201).json({ data: { mistake: item, mastery: await chapterMastery(req.user.id), schedule: { intervalDays, nextReviewDate: nextReviewAt.toISOString().slice(0, 10), status: item.status }, attempt: item.attempts[item.attempts.length - 1], session } });
};
exports.revisionSessions = async (req, res) => {
  const sessions = await RevisionSession.find({ studentId: req.user.id }).sort({ createdAt: -1 }).limit(60).lean();
  res.json({ data: sessions });
};

async function chapterMastery(studentId) {
  const rows = await Mistake.aggregate([{ $match: { studentId: new mongoose.Types.ObjectId(studentId) } }, { $unwind: { path: '$attempts', preserveNullAndEmptyArrays: true } }, { $group: { _id: { subject: '$subject', chapter: '$chapter' }, total: { $sum: { $cond: [{ $ne: [{ $type: '$attempts.attemptedAt' }, 'missing'] }, 1, 0] } }, correct: { $sum: { $cond: ['$attempts.correct', 1, 0] } }, open: { $max: { $cond: [{ $eq: ['$status', 'open'] }, 1, 0] } } } }]);
  return rows.map((x) => { const score = x.total ? Math.round(x.correct / x.total * 100) : 0; return { subject: x._id.subject, chapter: x._id.chapter, attempts: x.total, score, mastery: score >= 75 && !x.open ? 'green' : score >= 40 ? 'yellow' : 'red' }; });
}
exports.progress = async (req, res) => {
  const [chapters, mistakes, exams] = await Promise.all([chapterMastery(req.user.id), Mistake.find({ studentId: req.user.id }).select('subject chapter category status').lean(), Exam.find({ studentId: req.user.id, date: { $gte: new Date() } }).sort({ date: 1 }).limit(10).lean()]);
  const counts = {}; for (const m of mistakes) if (m.status === 'open') counts[m.category] = (counts[m.category] || 0) + 1;
  res.json({ data: { chapters, recurringPatterns: counts, upcomingExams: exams } });
};
exports.rescuePlan = async (req, res) => {
  const exam = await Exam.findOne({ studentId: req.user.id, date: { $gte: new Date() } }).sort({ date: 1 });
  const examDate = exam?.date || req.user.studentAcademic?.examDate;
  if (!examDate) fail(422, 'Add an upcoming exam date to generate a rescue plan.');
  const weak = (await chapterMastery(req.user.id)).filter((x) => x.mastery !== 'green').sort((a, b) => a.score - b.score).slice(0, 14);
  const plan = Array.from({ length: 7 }, (_, i) => ({ day: i + 1, date: new Date(Date.now() + i * 86400000).toISOString().slice(0, 10), tasks: weak.length ? [weak[i % weak.length]].map((c) => ({ subject: c.subject, chapter: c.chapter, minutes: c.mastery === 'red' ? 60 : 40, focus: c.mastery === 'red' ? 'Rebuild concept and retry open mistakes' : 'Recall and timed practice' })) : [] }));
  res.json({ data: { examDate, daysUntilExam: Math.ceil((new Date(examDate) - Date.now()) / 86400000), plan } });
};
exports.listStudyTasks = async (req, res) => {
  const filter = { studentId: req.user.id };
  if (req.query.from || req.query.to) filter.scheduledDate = {};
  if (req.query.from) filter.scheduledDate.$gte = new Date(req.query.from);
  if (req.query.to) filter.scheduledDate.$lte = new Date(req.query.to);
  res.json({ data: await StudyTask.find(filter).sort({ scheduledDate: 1, createdAt: 1 }).lean() });
};
exports.createStudyTask = async (req, res) => {
  const body = req.body || {};
  if (!body.title || !body.scheduledDate || Number.isNaN(Date.parse(body.scheduledDate))) fail(422, 'title and valid scheduledDate are required.');
  if (body.notes != null && (typeof body.notes !== 'string' || body.notes.length > 1000)) fail(422, 'notes must be 1000 characters or fewer.');
  if (body.sessionType != null && !['learning', 'active_recall', 'problem_solving', 'mock_test', 'targeted_revision'].includes(body.sessionType)) fail(422, 'sessionType is invalid.');
  const data = await StudyTask.create({ studentId: req.user.id, title: body.title, subject: body.subject, chapter: body.chapter, notes: body.notes, scheduledDate: body.scheduledDate, minutes: body.minutes, priority: body.priority, sessionType: body.sessionType });
  await notify(req.user.id, 'plan', 'Study block scheduled', `${data.title} · ${new Date(data.scheduledDate).toLocaleDateString()}.`, '/app/study-planner');
  res.status(201).json({ data });
};
exports.updateStudyTask = async (req, res) => {
  if (!oid(req.params.id)) fail(404, 'Study task not found.');
  const allowed = ['title', 'subject', 'chapter', 'notes', 'sessionType', 'scheduledDate', 'minutes', 'priority', 'completed']; const update = {};
  for (const key of Object.keys(req.body || {})) { if (!allowed.includes(key)) fail(422, `Cannot update ${key}.`); update[key] = req.body[key]; }
  if (update.scheduledDate && Number.isNaN(Date.parse(update.scheduledDate))) fail(422, 'scheduledDate must be valid.');
  if (update.notes != null && (typeof update.notes !== 'string' || update.notes.length > 1000)) fail(422, 'notes must be 1000 characters or fewer.');
  if (update.sessionType != null && !['learning', 'active_recall', 'problem_solving', 'mock_test', 'targeted_revision'].includes(update.sessionType)) fail(422, 'sessionType is invalid.');
  if (typeof update.completed === 'boolean') update.completedAt = update.completed ? new Date() : null;
  const data = await StudyTask.findOneAndUpdate({ _id: req.params.id, studentId: req.user.id }, { $set: update }, { returnDocument: 'after', runValidators: true });
  if (!data) fail(404, 'Study task not found.'); res.json({ data });
};

exports.addExam = async (req, res) => { const { name, date, subject, subjects = [], type, time, targetScore, notes, syllabusIds = [] } = req.body || {}; if (!name || !date || Number.isNaN(Date.parse(date))) fail(422, 'name and valid date are required.'); const data = await Exam.create({ studentId: req.user.id, name, date, subject, subjects, type, time, targetScore, notes, syllabusIds }); await notify(req.user.id, 'exam', 'Exam added to your calendar', `${name} · ${new Date(date).toLocaleDateString()}.`, '/app/exams'); res.status(201).json({ data }); };
function prepareErpImport(body, { requireFields = true } = {}) {
  const { format = 'rows', rows: inputRows, csv, demo = false } = body;
  const rows = demo ? DEMO_ROWS : format === 'csv' ? parseCsv(csv) : inputRows;
  if (!Array.isArray(rows) || rows.length > 1000) fail(422, 'Provide up to 1,000 tabular records.');
  const headers = rows.length ? Object.keys(rows[0]) : [];
  const mapping = { ...detectMapping(headers), ...(body.mapping || {}) };
  if (requireFields && (!mapping.name || !mapping.date)) fail(422, 'Map both an exam name column and an exam date column.');
  const normalized = rows.map((row, index) => ({ index: index + 1, row, value: normalizeRow(row, mapping) }));
  return { rows, mapping, normalized, demo };
}
exports.previewErpImport = async (req, res) => {
  const { normalized, mapping, rows, demo } = prepareErpImport(req.body || {}, { requireFields: false });
  res.json({ data: { demo, mapping, headers: rows.length ? Object.keys(rows[0]) : [], totalRows: rows.length, validRows: normalized.filter((item) => !item.value.error).length, invalidRows: normalized.filter((item) => item.value.error).length, sample: normalized.slice(0, 8).map(({ index, value, row }) => ({ row: index, name: value.name || '', date: value.date && !Number.isNaN(value.date.getTime()) ? value.date.toISOString().slice(0, 10) : '', subject: value.subject || '', marks: value.marks, maxMarks: value.maxMarks, error: value.error || '', source: demo ? 'demo' : 'erp_import', sourceRow: row })) } });
};
exports.importErpRecords = async (req, res) => {
  const { source = 'csv', demo = false } = req.body || {};
  if (!['csv', 'api', 'demo'].includes(source)) fail(422, 'Choose csv, api, or demo.');
  const prepared = prepareErpImport(req.body || {});
  const importSource = demo ? 'demo' : source === 'api' ? 'erp_api' : 'erp_import';
  const accepted = prepared.normalized.filter((item) => !item.value.error);
  const { unique, skipped: repeatedRows } = uniqueRows(accepted, prepared.mapping);
  let skipped = repeatedRows;
  let imported = 0; const records = [];
  for (const item of unique) {
    const sourceRecordId = item.sourceRecordId;
    const alreadyExists = await Exam.exists({ studentId: req.user.id, source: importSource, sourceRecordId });
    if (alreadyExists) { skipped += 1; continue; }
    const value = item.value;
    try {
      const exam = await Exam.create({ studentId: req.user.id, name: value.name, date: value.date, subject: value.subject, subjects: value.subject ? [value.subject] : [], marksObtained: value.marks, maxMarks: value.maxMarks, source: importSource, sourceRecordId });
      imported += 1; records.push({ row: item.index, examId: exam._id });
    } catch (error) { if (error.code === 11000) skipped += 1; else throw error; }
  }
  const rejected = prepared.normalized.filter((item) => item.value.error).map((item) => ({ row: item.index, reason: item.value.error }));
  res.json({ data: { source: importSource, demo, total: prepared.rows.length, imported, skipped, rejected: rejected.length, rejectedRows: rejected, records, message: `${imported} imported, ${skipped} skipped as duplicates, ${rejected.length} rejected.` } });
};
exports.listExams = async (req, res) => res.json({ data: await Exam.find({ studentId: req.user.id }).sort({ date: 1 }).lean() });
exports.updateExam = async (req, res) => {
  if (!oid(req.params.id)) fail(404, 'Exam not found.');
  const update = {};
  if (req.body?.name !== undefined) update.name = req.body.name;
  if (req.body?.date !== undefined) { if (Number.isNaN(Date.parse(req.body.date))) fail(422, 'date must be valid.'); update.date = req.body.date; }
  if (req.body?.subject !== undefined) update.subject = req.body.subject;
  for (const key of ['subjects', 'type', 'time', 'targetScore', 'notes']) if (req.body?.[key] !== undefined) update[key] = req.body[key];
  const exam = await Exam.findOneAndUpdate({ _id: req.params.id, studentId: req.user.id }, { $set: update }, { returnDocument: 'after', runValidators: true });
  if (!exam) fail(404, 'Exam not found.');
  res.json({ data: exam });
};
exports.deleteExam = async (req, res) => { if (!oid(req.params.id)) fail(404, 'Exam not found.'); const exam = await Exam.findOneAndDelete({ _id: req.params.id, studentId: req.user.id }); if (!exam) fail(404, 'Exam not found.'); res.json({ data: { deleted: true } }); };

exports.requestParentLink = async (req, res) => {
  const { studentId, studentEmail } = req.body || {};
  const student = studentId && oid(studentId)
    ? await User.findOne({ _id: studentId, role: 'student', accountStatus: 'active' }).select('_id')
    : studentEmail ? await User.findOne({ email: String(studentEmail).toLowerCase().trim(), role: 'student', accountStatus: 'active' }).select('_id') : null;
  if (!student) fail(404, 'Active student account not found.');
  const targetStudentId = student._id;
  const parentId = req.user.id;
  let link = await ParentStudent.findOne({ parentId, studentId: targetStudentId });
  const latestConsent = await Consent.findOne({ parentId, studentId: targetStudentId }).sort({ createdAt: -1, _id: -1 });
  if (link && latestConsent?.granted && !latestConsent.revokedAt) {
    if (link.status !== 'active') {
      link.status = 'active';
      link.linkedAt = link.linkedAt || latestConsent.recordedAt || latestConsent.createdAt || new Date();
      await link.save();
    }
    return res.json({ data: { link, message: 'This student is already linked.' } });
  }
  if (link?.status === 'pending') return res.json({ data: { link, message: 'A link request is already pending.' } });
  if (link) {
    link.status = 'pending';
    link.linkedAt = undefined;
    await link.save();
  } else {
    try { link = await ParentStudent.create({ parentId, studentId: targetStudentId, status: 'pending' }); }
    catch (error) {
      if (error.code !== 11000) throw error;
      link = await ParentStudent.findOne({ parentId, studentId: targetStudentId });
      if (!link) throw error;
    }
  }
  res.status(201).json({ data: { link, message: 'Link request sent for student approval.' } });
};
exports.studentConsents = async (req, res) => {
  const [history, pendingRequests] = await Promise.all([
    Consent.find({ studentId: req.user.id }).sort({ createdAt: -1, _id: -1 }).lean(),
    ParentStudent.find({ studentId: req.user.id, status: 'pending' }).populate('parentId', 'name email').lean(),
  ]);
  res.json({ data: { history, pendingRequests } });
};
exports.setConsent = async (req, res) => {
  const { parentId, granted, scope = 'account_and_academic_data' } = req.body || {};
  if (!oid(parentId) || typeof granted !== 'boolean') fail(422, 'parentId and boolean granted are required.');
  if (!['academic_progress', 'account_and_academic_data'].includes(scope)) fail(422, 'scope must be academic_progress or account_and_academic_data.');
  const parent = await User.findOne({ _id: parentId, role: 'parent', accountStatus: 'active' }).select('_id'); if (!parent) fail(404, 'Parent account not found.');
  const link = await ParentStudent.findOne({ parentId, studentId: req.user.id, status: { $in: ['pending', 'active'] } });
  if (!link) fail(403, 'The parent must have a pending or active link request first.');
  await Consent.create({ studentId: req.user.id, parentId, granted, scope, ...(granted ? {} : { revokedAt: new Date() }) });
  link.status = granted ? 'active' : 'revoked';
  if (granted) link.linkedAt = new Date();
  await link.save();
  res.status(201).json({ data: { parentId, granted, scope } });
};

exports.listNotifications = async (req, res) => {
  const [items, unread] = await Promise.all([
    Notification.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(100).lean(),
    Notification.countDocuments({ userId: req.user.id, readAt: null }),
  ]);
  res.json({ data: { items, unread } });
};
exports.listTutorConversations = async (req, res) => {
  const items = await TutorConversation.find({ studentId: req.user.id }).sort({ updatedAt: -1 }).limit(40).select('title mode explanationLanguage updatedAt messages').lean();
  res.json({ data: items.map((item) => ({ _id: item._id, title: item.title, mode: item.mode, explanationLanguage: item.explanationLanguage, updatedAt: item.updatedAt, messageCount: item.messages.length, preview: item.messages.at(-1)?.content?.slice(0, 180) || '' })) });
};
exports.getTutorConversation = async (req, res) => {
  if (!oid(req.params.id)) fail(404, 'Tutor conversation not found.', 'NOT_FOUND');
  const item = await TutorConversation.findOne({ _id: req.params.id, studentId: req.user.id }).lean();
  if (!item) fail(404, 'Tutor conversation not found.', 'NOT_FOUND');
  res.json({ data: item });
};
exports.studyTutor = async (req, res) => {
  const { message, conversationId, mode = 'explain', explanationLanguage = 'English', mistakeId } = req.body || {};
  if (typeof message !== 'string' || !message.trim() || message.length > 6000) fail(422, 'Enter a doubt of 6000 characters or fewer.');
  if (!['explain', 'hint', 'solve', 'check'].includes(mode) || !['English', 'Hinglish'].includes(explanationLanguage)) fail(422, 'Tutor mode or language is invalid.');
  let conversation = null;
  if (conversationId) {
    if (!oid(conversationId)) fail(404, 'Tutor conversation not found.', 'NOT_FOUND');
    conversation = await TutorConversation.findOne({ _id: conversationId, studentId: req.user.id });
    if (!conversation) fail(404, 'Tutor conversation not found.', 'NOT_FOUND');
  }
  const messages = [...(conversation?.messages || []).slice(-14).map((entry) => ({ role: entry.role, content: entry.content })), { role: 'user', content: message.trim() }];
  const contextMistakeId = mistakeId || conversation?.mistakeId;
  let context = '';
  if (contextMistakeId) {
    if (!oid(contextMistakeId)) fail(404, 'Saved question not found.', 'NOT_FOUND');
    const mistake = await Mistake.findOne({ _id: contextMistakeId, studentId: req.user.id }).select('subject chapter questionText studentAnswer correctAnswer diagnosis stepByStepSolution explanation');
    if (!mistake) fail(404, 'Saved question not found.', 'NOT_FOUND');
    context = [`${mistake.subject} · ${mistake.chapter}`, `Question: ${mistake.questionText}`, `Student answer: ${mistake.studentAnswer}`, `Reference answer: ${mistake.correctAnswer}`, `Diagnosis: ${mistake.diagnosis}`, `Solution: ${mistake.stepByStepSolution}`, `Concept: ${mistake.explanation}`].join('\n');
  }
  const result = await answerStudyDoubtWithFallback({ userId: req.user.id, messages, mode, explanationLanguage, context });
  if (!conversation) conversation = new TutorConversation({ studentId: req.user.id, title: message.trim().replace(/\s+/g, ' ').slice(0, 120), mistakeId: contextMistakeId || null });
  conversation.mode = mode;
  conversation.explanationLanguage = explanationLanguage;
  conversation.mistakeId = contextMistakeId || conversation.mistakeId || null;
  conversation.messages = [...conversation.messages.slice(-198), { role: 'user', content: message.trim() }, { role: 'assistant', content: result.answer, provider: result.provider, model: result.model }];
  await conversation.save();
  res.json({ data: { ...result, conversationId: conversation._id, messages: conversation.messages } });
};
exports.readNotification = async (req, res) => {
  if (!oid(req.params.id)) fail(404, 'Notification not found.');
  const item = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, { $set: { readAt: new Date() } }, { returnDocument: 'after' });
  if (!item) fail(404, 'Notification not found.');
  res.json({ data: item });
};
exports.readAllNotifications = async (req, res) => {
  await Notification.updateMany({ userId: req.user.id, readAt: null }, { $set: { readAt: new Date() } });
  res.json({ data: { updated: true } });
};

async function getLinkedStudent(parentId, studentId) {
  if (!oid(studentId)) fail(404, 'Linked student not found.');
  // A link request is scoped to this parent/student pair. The student's latest
  // consent is authoritative, so a stale status on the link row cannot hide a
  // separately approved student or override a later revocation.
  const link = await ParentStudent.findOne({ parentId, studentId });
  const consent = await Consent.findOne({ parentId, studentId }).sort({ createdAt: -1, _id: -1 });
  if (!link || !consent?.granted || consent.revokedAt) fail(404, 'Linked student not found.');
  return User.findOne({ _id: studentId, role: 'student' }).select('name email studentAcademic createdAt');
}
exports.parentChildren = async (req, res) => {
  const links = await ParentStudent.find({ parentId: req.user.id }).select('studentId').lean();
  const studentIds = [...new Map(links.map((link) => [String(link.studentId), link.studentId])).values()];
  const [students, consents] = await Promise.all([
    User.find({ _id: { $in: studentIds }, role: 'student', accountStatus: 'active' }).select('name email studentAcademic createdAt').lean(),
    Consent.find({ parentId: req.user.id, studentId: { $in: studentIds } }).sort({ createdAt: -1, _id: -1 }).lean(),
  ]);
  const latestConsentByStudent = new Map();
  for (const consent of consents) {
    const id = String(consent.studentId);
    if (!latestConsentByStudent.has(id)) latestConsentByStudent.set(id, consent);
  }
  const data = students.filter((student) => {
    const consent = latestConsentByStudent.get(String(student._id));
    return consent?.granted && !consent.revokedAt;
  });
  res.json({ data });
};
exports.parentConsents = async (req, res) => {
  const records = await Consent.find({ parentId: req.user.id }).populate('studentId', 'name email studentAcademic').sort({ updatedAt: -1, _id: -1 }).lean();
  res.json({ data: records.filter((record) => record.studentId) });
};
exports.parentSubscriptions = async (req, res) => {
  const data = await Subscription.find({ userId: req.user.id }).sort({ createdAt: -1 }).lean();
  res.json({ data });
};
exports.parentProgress = async (req, res) => {
  const student = await getLinkedStudent(req.user.id, req.params.studentId);
  const [chapters, mistakes, exams] = await Promise.all([chapterMastery(student.id), Mistake.find({ studentId: student.id, status: 'open' }).select('subject chapter category').lean(), Exam.find({ studentId: student.id, date: { $gte: new Date() } }).sort({ date: 1 }).lean()]);
  const patterns = {}; for (const m of mistakes) patterns[m.category] = (patterns[m.category] || 0) + 1;
  res.json({ data: { student, chapters, recurringPatterns: patterns, upcomingExams: exams } });
};
exports.parentWeeklyReport = async (req, res) => {
  const student = await getLinkedStudent(req.user.id, req.params.studentId); const since = new Date(Date.now() - 7 * 86400000);
  const [mistakesAdded, attempts, chapters] = await Promise.all([Mistake.countDocuments({ studentId: student.id, createdAt: { $gte: since } }), Mistake.aggregate([{ $match: { studentId: student._id } }, { $unwind: '$attempts' }, { $match: { 'attempts.attemptedAt': { $gte: since } } }, { $group: { _id: null, total: { $sum: 1 }, correct: { $sum: { $cond: ['$attempts.correct', 1, 0] } } } }]), chapterMastery(student.id)]);
  res.json({ data: { student: { id: student.id, name: student.name }, period: { from: since, to: new Date() }, mistakesAdded, revisionAttempts: attempts[0]?.total || 0, correctAttempts: attempts[0]?.correct || 0, weakChapters: chapters.filter((x) => x.mastery === 'red') } });
};

exports.adminListUsers = async (req, res) => {
  const { page, limit } = pageArgs(req); const filter = {};
  if (req.query.role) filter.role = req.query.role; if (req.query.status) filter.accountStatus = req.query.status;
  if (req.query.search) { const search = String(req.query.search).trim().slice(0, 100); filter.$or = [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }]; }
  const [data, total] = await Promise.all([User.find(filter).select('name email role accountStatus emailVerified studentAcademic createdAt').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), User.countDocuments(filter)]);
  res.json(paginated(data, total, page, limit));
};
exports.adminStudents = async (req, res) => {
  const { page, limit } = pageArgs(req);
  const [students, total] = await Promise.all([User.find({ role: 'student' }).select('name email accountStatus emailVerified studentAcademic createdAt').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), User.countDocuments({ role: 'student' })]);
  const ids = students.map((s) => s._id);
  const links = await ParentStudent.find({ studentId: { $in: ids }, status: 'active' }).populate('parentId', 'name email accountStatus').lean();
  const byStudent = new Map();
  for (const link of links) { const key = String(link.studentId); byStudent.set(key, [...(byStudent.get(key) || []), link.parentId]); }
  res.json(paginated(students.map((student) => ({ ...student, parents: byStudent.get(String(student._id)) || [] })), total, page, limit));
};
exports.adminParents = async (req, res) => {
  const { page, limit } = pageArgs(req);
  const [parents, total] = await Promise.all([User.find({ role: 'parent' }).select('name email accountStatus emailVerified createdAt').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), User.countDocuments({ role: 'parent' })]);
  const ids = parents.map((p) => p._id);
  const links = await ParentStudent.find({ parentId: { $in: ids }, status: 'active' }).populate('studentId', 'name email accountStatus studentAcademic').lean();
  const consents = await Consent.find({ parentId: { $in: ids } }).sort({ createdAt: -1 }).lean();
  res.json(paginated(parents.map((parent) => ({ ...parent, children: links.filter((link) => String(link.parentId) === String(parent._id)).map((link) => link.studentId), consentRecords: consents.filter((consent) => String(consent.parentId) === String(parent._id)) })), total, page, limit));
};
exports.adminUpdateUser = async (req, res) => {
  if (!oid(req.params.id)) fail(404, 'User not found.');
  const user = await User.findById(req.params.id); if (!user) fail(404, 'User not found.');
  const { accountStatus } = req.body || {}; if (!['active', 'suspended', 'disabled'].includes(accountStatus)) fail(422, 'accountStatus must be active, suspended, or disabled.');
  user.accountStatus = accountStatus; await user.save();
  await logAdminActivity(req, 'account_status_changed', 'user', user._id, `Changed account status for ${user.email} to ${accountStatus}.`);
  res.json({ data: user.toSafeObject() });
};
exports.adminUpdateUserRole = async (req, res) => {
  if (req.user.role !== 'platform_admin') fail(403, 'Only platform administrators can manage account roles.');
  if (!oid(req.params.id)) fail(404, 'User not found.');
  const role = req.body?.role;
  if (!['student', 'parent', 'teacher'].includes(role)) fail(422, 'Role must be student, parent, or teacher.');
  const user = await User.findById(req.params.id);
  if (!user || ['school_admin', 'platform_admin'].includes(user.role)) fail(404, 'User not found.');
  const previousRole = user.role;
  user.role = role;
  await user.save();
  if (previousRole === 'student' && role !== 'student') {
    await ParentStudent.updateMany({ studentId: user._id, status: { $ne: 'revoked' } }, { $set: { status: 'revoked' } });
    await Consent.updateMany({ studentId: user._id, granted: true, revokedAt: null }, { $set: { granted: false, revokedAt: new Date() } });
  }
  await logAdminActivity(req, 'account_role_changed', 'user', user._id, `Changed account role for ${user.email} from ${previousRole} to ${role}.`);
  res.json({ data: user.toSafeObject() });
};
exports.adminSyllabusCreate = async (req, res) => { const data = await Syllabus.create(req.body); await logAdminActivity(req, 'syllabus_created', 'syllabus', data._id, `Added ${data.subject} · ${data.chapter} to the syllabus.`); res.status(201).json({ data }); };
exports.adminSyllabusUpdate = async (req, res) => { if (!oid(req.params.id)) fail(404, 'Syllabus item not found.'); const data = await Syllabus.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after', runValidators: true }); if (!data) fail(404, 'Syllabus item not found.'); await logAdminActivity(req, 'syllabus_updated', 'syllabus', data._id, `Updated ${data.subject} · ${data.chapter} in the syllabus.`); res.json({ data }); };
exports.adminSyllabusDelete = async (req, res) => { if (!oid(req.params.id)) fail(404, 'Syllabus item not found.'); const data = await Syllabus.findByIdAndDelete(req.params.id); if (!data) fail(404, 'Syllabus item not found.'); await logAdminActivity(req, 'syllabus_deleted', 'syllabus', data._id, `Removed ${data.subject} · ${data.chapter} from the syllabus.`); res.json({ data: { deleted: true } }); };
exports.adminRubrics = async (_req, res) => res.json({ data: await MarkingRubric.find().sort({ board: 1, classLevel: 1, subject: 1, chapter: 1 }).lean() });
exports.adminRubricCreate = async (req, res) => {
  const body = req.body || {};
  if (!Array.isArray(body.criteria) || !body.criteria.length || body.criteria.length > 30) fail(422, 'Add between one and 30 marking criteria.');
  if (body.criteria.reduce((sum, criterion) => sum + Number(criterion.marks || 0), 0) !== Number(body.totalMarks)) fail(422, 'Criterion marks must add up to total marks.');
  const data = await MarkingRubric.create(body);
  await logAdminActivity(req, 'rubric_created', 'rubric', data._id, `Added a ${data.subject} · ${data.chapter} marking rubric.`);
  res.status(201).json({ data });
};
exports.adminRubricDelete = async (req, res) => {
  if (!oid(req.params.id)) fail(404, 'Rubric not found.');
  const data = await MarkingRubric.findByIdAndDelete(req.params.id);
  if (!data) fail(404, 'Rubric not found.');
  await logAdminActivity(req, 'rubric_deleted', 'rubric', data._id, `Removed a ${data.subject} · ${data.chapter} marking rubric.`);
  res.json({ data: { deleted: true } });
};
exports.adminQuestions = async (req, res) => { const { page, limit } = pageArgs(req); const filter = {}; if (req.query.subject) filter.subject = req.query.subject; if (req.query.chapter) filter.chapter = req.query.chapter; const [data, total] = await Promise.all([Question.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), Question.countDocuments(filter)]); res.json(paginated(data, total, page, limit)); };
exports.adminQuestionCreate = async (req, res) => { const data = await Question.create(req.body); await logAdminActivity(req, 'question_created', 'question', data._id, `Added a ${data.subject} · ${data.chapter} question.`); res.status(201).json({ data }); };
exports.adminQuestionUpdate = async (req, res) => { if (!oid(req.params.id)) fail(404, 'Question not found.'); const data = await Question.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after', runValidators: true }); if (!data) fail(404, 'Question not found.'); await logAdminActivity(req, 'question_updated', 'question', data._id, `Updated a ${data.subject} · ${data.chapter} question.`); res.json({ data }); };
exports.adminQuestionDelete = async (req, res) => { if (!oid(req.params.id)) fail(404, 'Question not found.'); const data = await Question.findByIdAndDelete(req.params.id); if (!data) fail(404, 'Question not found.'); await logAdminActivity(req, 'question_deleted', 'question', data._id, `Removed a ${data.subject} · ${data.chapter} question.`); res.json({ data: { deleted: true } }); };
exports.adminUsage = async (_req, res) => {
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const sevenDaysAgo = new Date(Date.now() - 7 * 86400000);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000);
  const [totalUsers, students, parents, admins, activeUsers, inactiveUsers, questions, syllabus, requestsToday, aiTrend, operationUsage, registrationTrend, recentUsers, activities, activeSubscriptions, dailyLimit] = await Promise.all([
    User.countDocuments(), User.countDocuments({ role: 'student' }), User.countDocuments({ role: 'parent' }), User.countDocuments({ role: { $in: ['school_admin', 'platform_admin'] } }),
    User.countDocuments({ accountStatus: 'active' }), User.countDocuments({ accountStatus: { $in: ['suspended', 'disabled'] } }),
    Question.countDocuments({ active: true }),
    Syllabus.aggregate([{ $match: { active: true } }, { $group: { _id: null, classes: { $addToSet: '$classLevel' }, boards: { $addToSet: '$board' }, subjects: { $addToSet: '$subject' }, chapters: { $sum: 1 } } }]),
    AiUsage.aggregate([{ $match: { operation: { $ne: 'image_scan_limit_bucket' }, createdAt: { $gte: todayStart } } }, { $group: { _id: null, requests: { $sum: '$units' } } }]).then((rows) => rows[0]?.requests || 0),
    AiUsage.aggregate([{ $match: { operation: { $ne: 'image_scan_limit_bucket' }, createdAt: { $gte: sevenDaysAgo } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, requests: { $sum: '$units' } } }, { $sort: { _id: 1 } }]),
    AiUsage.aggregate([{ $match: { operation: { $ne: 'image_scan_limit_bucket' }, createdAt: { $gte: todayStart } } }, { $group: { _id: '$operation', requests: { $sum: '$units' }, errors: { $sum: { $cond: [{ $eq: ['$status', 'error'] }, '$units', 0] } } } }, { $sort: { requests: -1, _id: 1 } }]),
    User.aggregate([{ $match: { createdAt: { $gte: thirtyDaysAgo } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, total: { $sum: 1 }, students: { $sum: { $cond: [{ $eq: ['$role', 'student'] }, 1, 0] } }, parents: { $sum: { $cond: [{ $eq: ['$role', 'parent'] }, 1, 0] } } } }, { $sort: { _id: 1 } }]),
    User.find().select('name email role accountStatus createdAt').sort({ createdAt: -1 }).limit(8).lean(),
    AdminActivity.find().populate('actorId', 'name role').sort({ createdAt: -1 }).limit(8).lean(),
    Subscription.countDocuments({ status: 'active', $or: [{ endsAt: null }, { endsAt: { $gt: new Date() } }] }),
    currentDailyLimit(),
  ]);
  const taxonomy = syllabus[0] || { classes: [], boards: [], subjects: [], chapters: 0 };
  const activityTrend = await AdminActivity.aggregate([{ $match: { createdAt: { $gte: sevenDaysAgo } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, actions: { $sum: 1 } } }, { $sort: { _id: 1 } }]);
  res.json({ data: {
    users: { total: totalUsers, students, parents, admins, active: activeUsers, inactive: inactiveUsers, distribution: [{ role: 'Student', count: students }, { role: 'Parent', count: parents }, { role: 'Admin', count: admins }] },
    content: { questions, classes: taxonomy.classes.length, boards: taxonomy.boards.length, subjects: taxonomy.subjects.length, chapters: taxonomy.chapters },
    subscriptions: { active: activeSubscriptions },
    ai: { dailyLimitPerStudent: dailyLimit, dailyImageScanLimit: null, unlimitedImageAnalysis: true, requestsToday, trend: aiTrend, byOperation: operationUsage },
    registrations: registrationTrend,
    activity: { trend: activityTrend, recent: activities },
    recentUsers,
  } });
};
exports.adminUpdateLimit = async (req, res) => {
  const limit = Number(req.body?.dailyAiLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 10000) fail(422, 'dailyAiLimit must be an integer from 1 to 10000.');
  const config = await PlatformConfig.findOneAndUpdate({ key: 'usage_limits' }, { $set: { dailyAiLimit: limit, updatedBy: req.user.id } }, { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true });
  await logAdminActivity(req, 'ai_limit_changed', 'platform_config', config._id, `Changed daily AI request limit to ${limit}.`);
  res.json({ data: { dailyAiLimit: config.dailyAiLimit } });
};
exports.adminSubscriptions = async (req, res) => {
  const { page, limit } = pageArgs(req);
  const [items, total] = await Promise.all([Subscription.find().populate('userId', 'name email role').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), Subscription.countDocuments()]);
  res.json(paginated(items, total, page, limit));
};
exports.adminExams = async (req, res) => {
  const { page, limit } = pageArgs(req);
  const [items, total] = await Promise.all([Exam.find().populate('studentId', 'name email studentAcademic').sort({ date: 1 }).skip((page - 1) * limit).limit(limit).lean(), Exam.countDocuments()]);
  res.json(paginated(items.filter((item) => item.studentId), total, page, limit));
};
exports.adminSubscriptionCreate = async (req, res) => {
  const user = oid(req.body?.userId) ? await User.findOne({ _id: req.body.userId, role: { $in: ['student', 'parent'] } }) : null;
  if (!user) fail(422, 'Choose an existing student or parent account.');
  const item = await Subscription.create({ userId: user._id, plan: req.body.plan, status: req.body.status || 'active', startedAt: req.body.startedAt || new Date(), endsAt: req.body.endsAt || null, provider: req.body.provider || 'manual' });
  await logAdminActivity(req, 'subscription_created', 'subscription', item._id, `Added ${item.plan} subscription for ${user.email}.`);
  res.status(201).json({ data: await item.populate('userId', 'name email role') });
};
exports.adminSubscriptionUpdate = async (req, res) => {
  if (!oid(req.params.id)) fail(404, 'Subscription not found.');
  const allowed = ['plan', 'status', 'startedAt', 'endsAt', 'provider'];
  if (Object.keys(req.body || {}).some((key) => !allowed.includes(key))) fail(422, 'Only plan, status, startedAt, endsAt, and provider may be updated.');
  const item = await Subscription.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after', runValidators: true }).populate('userId', 'name email role');
  if (!item) fail(404, 'Subscription not found.');
  await logAdminActivity(req, 'subscription_updated', 'subscription', item._id, `Updated ${item.plan} subscription for ${item.userId.email}.`);
  res.json({ data: item });
};
exports.adminSubscriptionDelete = async (req, res) => {
  if (!oid(req.params.id)) fail(404, 'Subscription not found.');
  const item = await Subscription.findByIdAndDelete(req.params.id).populate('userId', 'email');
  if (!item) fail(404, 'Subscription not found.');
  await logAdminActivity(req, 'subscription_deleted', 'subscription', item._id, `Removed subscription for ${item.userId.email}.`);
  res.json({ data: { deleted: true } });
};
