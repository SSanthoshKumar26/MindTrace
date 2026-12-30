const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  plan: { type: String, required: true, trim: true, maxlength: 80 },
  status: { type: String, enum: ['trialing', 'active', 'past_due', 'canceled', 'expired'], default: 'active', index: true },
  startedAt: { type: Date, default: Date.now },
  endsAt: { type: Date, default: null },
  provider: { type: String, default: 'manual', trim: true, maxlength: 40 },
}, { timestamps: true });

subscriptionSchema.index({ status: 1, endsAt: 1 });

const Subscription = mongoose.models.Subscription || mongoose.model('Subscription', subscriptionSchema);
module.exports = { Subscription };
