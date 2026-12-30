const mongoose = require('mongoose');

const revisionSessionSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  idempotencyKey: { type: String, required: true, maxlength: 180 },
  mistakeIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Mistake' }],
  results: [{
    mistakeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Mistake', required: true },
    attemptId: { type: mongoose.Schema.Types.ObjectId, required: true },
    correct: { type: Boolean, required: true },
    attemptedAt: { type: Date, default: Date.now },
  }],
  status: { type: String, enum: ['in_progress', 'completed'], default: 'in_progress' },
  completedAt: { type: Date, default: null },
}, { timestamps: true });

revisionSessionSchema.index({ studentId: 1, idempotencyKey: 1 }, { unique: true });
revisionSessionSchema.index({ studentId: 1, createdAt: -1 });

const RevisionSession = mongoose.models.RevisionSession || mongoose.model('RevisionSession', revisionSessionSchema);
module.exports = { RevisionSession };
