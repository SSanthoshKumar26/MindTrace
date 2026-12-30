const mongoose = require('mongoose');
const examSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  date: { type: Date, required: true },
  subject: { type: String, trim: true, maxlength: 100 },
  subjects: [{ type: String, trim: true, maxlength: 100 }],
  type: { type: String, trim: true, maxlength: 80 },
  time: { type: String, trim: true, maxlength: 20 },
  targetScore: { type: String, trim: true, maxlength: 40 },
  notes: { type: String, trim: true, maxlength: 1000 },
  syllabusIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Syllabus' }],
  marksObtained: { type: Number, min: 0 },
  maxMarks: { type: Number, min: 0 },
  source: { type: String, enum: ['manual', 'erp_import', 'erp_api', 'demo'], default: 'manual' },
  sourceRecordId: { type: String, trim: true, maxlength: 180 },
}, { timestamps: true });
examSchema.index({ studentId: 1, source: 1, sourceRecordId: 1 }, { unique: true, partialFilterExpression: { sourceRecordId: { $type: 'string' } } });
const Exam = mongoose.models.Exam || mongoose.model('Exam', examSchema);
module.exports = { Exam };
