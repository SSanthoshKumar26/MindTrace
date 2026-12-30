const mongoose = require('mongoose');
const questionSchema = new mongoose.Schema({
  text: { type: String, required: true, maxlength: 12000 },
  answer: { type: String, default: '', maxlength: 12000 },
  subject: { type: String, required: true, maxlength: 100 },
  chapter: { type: String, required: true, maxlength: 160 },
  classLevel: { type: Number, min: 1, max: 12 },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  questionType: { type: String, enum: ['mcq', 'short_answer', 'long_answer', 'numerical', 'other'], default: 'other' },
  marks: { type: Number, min: 1, max: 100, default: 1 },
  board: { type: String, default: 'CBSE', maxlength: 80 },
  year: { type: Number, min: 1950, max: 2100 },
  active: { type: Boolean, default: true },
}, { timestamps: true });
questionSchema.index({ subject: 1, chapter: 1, marks: 1, active: 1 });
const Question = mongoose.models.Question || mongoose.model('Question', questionSchema);
module.exports = { Question };
