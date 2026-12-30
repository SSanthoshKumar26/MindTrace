const mongoose = require('mongoose');

const syllabusSchema = new mongoose.Schema({
  classLevel: { type: Number, required: true, min: 1, max: 12 },
  board: { type: String, required: true, trim: true, maxlength: 80 },
  curriculumYear: { type: String, trim: true, maxlength: 12 },
  sourceUrl: { type: String, trim: true, maxlength: 500 },
  subject: { type: String, required: true, trim: true, maxlength: 100 },
  subjectCode: { type: String, trim: true, uppercase: true, maxlength: 24 },
  chapter: { type: String, required: true, trim: true, maxlength: 160 },
  chapterCode: { type: String, trim: true, uppercase: true, maxlength: 32 },
  order: { type: Number, default: 0, min: 0 },
  topics: [{ type: String, trim: true, maxlength: 160 }],
  active: { type: Boolean, default: true },
}, { timestamps: true });
syllabusSchema.index({ classLevel: 1, board: 1, subject: 1, order: 1 });
syllabusSchema.index({ classLevel: 1, board: 1, chapterCode: 1 }, { unique: true, partialFilterExpression: { chapterCode: { $type: 'string' } } });
const Syllabus = mongoose.models.Syllabus || mongoose.model('Syllabus', syllabusSchema);
module.exports = { Syllabus };
