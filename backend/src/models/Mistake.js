const mongoose = require('mongoose');
const mistakeSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  idempotencyKey: { type: String, maxlength: 100, default: undefined },
  syllabusId: { type: mongoose.Schema.Types.ObjectId, ref: 'Syllabus', default: null },
  subject: { type: String, required: true, trim: true, maxlength: 100 },
  chapter: { type: String, required: true, trim: true, maxlength: 160 },
  topic: { type: String, default: '', trim: true, maxlength: 160 },
  questionText: { type: String, default: '', maxlength: 12000 },
  options: [{ type: String, maxlength: 1000 }],
  equations: [{ type: String, maxlength: 1000 }],
  diagramDescription: { type: String, default: '', maxlength: 4000 },
  uncertaintyFlags: [{ type: String, maxlength: 500 }],
  mistakeTypes: [{ type: String, maxlength: 40 }],
  studentAnswer: { type: String, default: '', maxlength: 12000 },
  correctAnswer: { type: String, default: '', maxlength: 12000 },
  answerAssessment: { type: String, enum: ['Correct', 'Partially Correct', 'Incorrect', 'Unclear'], default: 'Unclear' },
  stepByStepSolution: { type: String, default: '', maxlength: 12000 },
  conceptExplanation: { type: String, default: '', maxlength: 12000 },
  diagnosis: { type: String, default: '', maxlength: 12000 },
  explanation: { type: String, default: '', maxlength: 12000 },
  explanationLanguage: { type: String, enum: ['English', 'Hinglish'], default: 'English' },
  source: { type: String, default: '', maxlength: 200 },
  imageUrl: { type: String, default: '', maxlength: 2048 },
  image: { data: { type: String, select: false }, mimeType: { type: String, maxlength: 80 } },
  sources: [{ name: { type: String, maxlength: 240 }, data: { type: String, select: false }, mimeType: { type: String, maxlength: 80 } }],
  category: { type: String, enum: ['concept_gap', 'silly_mistake', 'forgot_formula', 'ran_out_of_time'], default: 'concept_gap' },
  status: { type: String, enum: ['open', 'resolved'], default: 'open', index: true },
  nextReviewAt: { type: Date, default: Date.now, index: true },
  intervalDays: { type: Number, min: 1, max: 30, default: 1 },
  attempts: [{ answer: { type: String, maxlength: 12000 }, correct: Boolean, confidence: { type: Number, min: 1, max: 5 }, difficulty: { type: Number, min: 1, max: 5 }, attemptedAt: { type: Date, default: Date.now } }],
}, { timestamps: true });
mistakeSchema.index({ studentId: 1, status: 1, nextReviewAt: 1 });
mistakeSchema.index({ studentId: 1, idempotencyKey: 1 }, { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } });
mistakeSchema.statics.createIdempotently = async function createIdempotently(input) {
  try { return await this.create(input); }
  catch (error) {
    if (error.code !== 11000 || !input.idempotencyKey) throw error;
    const existing = await this.findOne({ studentId: input.studentId, idempotencyKey: input.idempotencyKey });
    if (!existing) throw error;
    existing.$locals.idempotentReplay = true;
    return existing;
  }
};
const Mistake = mongoose.models.Mistake || mongoose.model('Mistake', mistakeSchema);
module.exports = { Mistake };
