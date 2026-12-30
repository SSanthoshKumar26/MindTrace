const mongoose = require('mongoose');
const aiUsageSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  operation: { type: String, required: true, maxlength: 60 },
  provider: { type: String, maxlength: 40 },
  tier: { type: String, maxlength: 60 },
  model: { type: String, maxlength: 100 },
  durationMs: { type: Number, min: 0 },
  errorCode: { type: String, maxlength: 80 },
  units: { type: Number, default: 1, min: 0 },
  dayKey: { type: String, maxlength: 10, select: false },
  status: { type: String, enum: ['success', 'error'], required: true },
  createdAt: { type: Date, default: Date.now, index: true },
});
aiUsageSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 400 });
aiUsageSchema.index({ userId: 1, operation: 1, dayKey: 1 }, { unique: true, partialFilterExpression: { dayKey: { $type: 'string' } } });
const AiUsage = mongoose.models.AiUsage || mongoose.model('AiUsage', aiUsageSchema);
module.exports = { AiUsage };
