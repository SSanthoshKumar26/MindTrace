const mongoose = require('mongoose');

const aiDailyQuotaSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  dayKey: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  used: { type: Number, required: true, default: 0, min: 0, max: 5 },
}, { timestamps: true });

aiDailyQuotaSchema.index({ userId: 1, dayKey: 1 }, { unique: true });

const AiDailyQuota = mongoose.models.AiDailyQuota || mongoose.model('AiDailyQuota', aiDailyQuotaSchema);
module.exports = { AiDailyQuota };
