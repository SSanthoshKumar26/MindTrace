const mongoose = require('mongoose');
const studyTaskSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  subject: { type: String, trim: true, maxlength: 100 },
  chapter: { type: String, trim: true, maxlength: 160 },
  notes: { type: String, trim: true, maxlength: 1000, default: '' },
  scheduledDate: { type: Date, required: true, index: true },
  minutes: { type: Number, min: 5, max: 360, default: 45 },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  sessionType: { type: String, enum: ['learning', 'active_recall', 'problem_solving', 'mock_test', 'targeted_revision'], default: 'learning' },
  completed: { type: Boolean, default: false },
  completedAt: Date,
}, { timestamps: true });
studyTaskSchema.index({ studentId: 1, scheduledDate: 1, completed: 1 });
const StudyTask = mongoose.models.StudyTask || mongoose.model('StudyTask', studyTaskSchema);
module.exports = { StudyTask };
