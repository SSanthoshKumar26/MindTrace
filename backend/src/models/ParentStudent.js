const mongoose = require('mongoose');
const parentStudentSchema = new mongoose.Schema({
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['pending', 'active', 'revoked'], default: 'pending' },
  linkedAt: Date,
}, { timestamps: true });
parentStudentSchema.index({ parentId:  1, studentId: 1 }, { unique: true });
parentStudentSchema.index({ studentId: 1, status: 1 });
const ParentStudent = mongoose.models.ParentStudent || mongoose.model('ParentStudent', parentStudentSchema);
module.exports = { ParentStudent };
