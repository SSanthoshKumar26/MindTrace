const mongoose = require('mongoose');
const markingRubricSchema = new mongoose.Schema({
  board: { type: String, required: true, trim: true, maxlength: 80 },
  classLevel: { type: Number, required: true, min: 9, max: 12 },
  subject: { type: String, required: true, trim: true, maxlength: 100 },
  chapter: { type: String, required: true, trim: true, maxlength: 160 },
  question: { type: String, required: true, trim: true, maxlength: 12000 },
  totalMarks: { type: Number, required: true, min: 1, max: 100 },
  criteria: [{ label: { type: String, required: true, trim: true, maxlength: 200 }, keywords: [{ type: String, trim: true, maxlength: 100 }], marks: { type: Number, required: true, min: 0, max: 100 } }],
  active: { type: Boolean, default: true },
}, { timestamps: true });
markingRubricSchema.index({ board: 1, classLevel: 1, subject: 1, chapter: 1, active: 1 });
const MarkingRubric = mongoose.models.MarkingRubric || mongoose.model('MarkingRubric', markingRubricSchema);
module.exports = { MarkingRubric };
