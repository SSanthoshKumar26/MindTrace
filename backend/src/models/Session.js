const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  refreshTokenHash: { type: String, required: true, select: false },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  revokedAt: { type: Date, default: null, index: true },
  lastUsedAt: { type: Date, default: Date.now },
  userAgent: { type: String, default: '', maxlength: 500 },
  ipAddress: { type: String, default: '', maxlength: 80 },
}, { timestamps: true });

const Session = mongoose.models.Session || mongoose.model('Session', sessionSchema);
module.exports = { Session };
