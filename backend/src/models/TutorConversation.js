const mongoose = require('mongoose');

const tutorConversationSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  mistakeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Mistake', default: null },
  mode: { type: String, enum: ['explain', 'hint', 'solve', 'check'], default: 'explain' },
  explanationLanguage: { type: String, enum: ['English', 'Hinglish'], default: 'English' },
  messages: [{
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true, maxlength: 6000 },
    provider: { type: String, maxlength: 40 },
    model: { type: String, maxlength: 100 },
    createdAt: { type: Date, default: Date.now },
  }],
}, { timestamps: true });

tutorConversationSchema.index({ studentId: 1, updatedAt: -1 });

const TutorConversation = mongoose.models.TutorConversation || mongoose.model('TutorConversation', tutorConversationSchema);
module.exports = { TutorConversation };
