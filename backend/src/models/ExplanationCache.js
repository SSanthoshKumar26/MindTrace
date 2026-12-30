const mongoose = require('mongoose');
const explanationCacheSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  result: { type: mongoose.Schema.Types.Mixed, required: true },
  expiresAt: { type: Date, required: true },
}, { timestamps: true });
explanationCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
const ExplanationCache = mongoose.models.ExplanationCache || mongoose.model('ExplanationCache', explanationCacheSchema);
module.exports = { ExplanationCache };
