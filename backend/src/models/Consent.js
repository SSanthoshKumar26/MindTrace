const mongoose = require('mongoose');
const consentSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  granted: { type: Boolean, required: true },
  scope: { type: String, enum: ['academic_progress', 'account_and_academic_data'], default: 'account_and_academic_data' },
  recordedAt: { type: Date, default: Date.now },
  revokedAt: Date,
}, { timestamps: true });
consentSchema.index({ studentId: 1, parentId: 1, granted: 1 });
const Consent = mongoose.models.Consent || mongoose.model('Consent', consentSchema);
module.exports = { Consent };
