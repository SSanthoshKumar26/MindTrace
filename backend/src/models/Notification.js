const mongoose = require('mongoose');
const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['revision', 'exam', 'insight', 'plan', 'consent'], default: 'insight' },
  title: { type: String, required: true, maxlength: 160 },
  body: { type: String, default: '', maxlength: 500 },
  link: { type: String, default: '/app/dashboard', maxlength: 300 },
  readAt: { type: Date, default: null },
}, { timestamps: true });
notificationSchema.index({ userId: 1, createdAt: -1 });
const Notification = mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
module.exports = { Notification };
