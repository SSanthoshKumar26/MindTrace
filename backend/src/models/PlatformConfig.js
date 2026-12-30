const mongoose = require('mongoose');
const platformConfigSchema = new mongoose.Schema({
  key: { type: String, enum: ['usage_limits'], required: true, unique: true },
  dailyAiLimit: { type: Number, min: 1, max: 10000, default: 20 },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });
const PlatformConfig = mongoose.models.PlatformConfig || mongoose.model('PlatformConfig', platformConfigSchema);
module.exports = { PlatformConfig };
