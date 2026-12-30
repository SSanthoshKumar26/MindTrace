const mongoose = require('mongoose');

const adminActivitySchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  action: { type: String, required: true, trim: true, maxlength: 60 },
  targetType: { type: String, required: true, trim: true, maxlength: 60 },
  targetId: { type: mongoose.Schema.Types.ObjectId, default: null },
  summary: { type: String, required: true, trim: true, maxlength: 240 },
}, { timestamps: true });

adminActivitySchema.index({ createdAt: -1 });

const AdminActivity = mongoose.models.AdminActivity || mongoose.model('AdminActivity', adminActivitySchema);
module.exports = { AdminActivity };
