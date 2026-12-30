const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['student', 'parent', 'teacher', 'school_admin', 'platform_admin'], default: 'student', required: true, index: true },
  accountStatus: { type: String, enum: ['active', 'suspended', 'disabled'], default: 'active', required: true, index: true },
  emailVerified: { type: Boolean, default: false },
  emailVerificationTokenHash: { type: String, select: false, index: { sparse: true } },
  emailVerificationExpiresAt: { type: Date, select: false },
  passwordResetTokenHash: { type: String, select: false, index: { sparse: true } },
  passwordResetExpiresAt: { type: Date, select: false },
  tokenVersion: { type: Number, default: 0, select: false },
  profileImage: { type: String, default: '', maxlength: 2048 },
  profile: {
    phone: { type: String, default: '', maxlength: 32 },
    timezone: { type: String, default: 'Asia/Kolkata', maxlength: 80 },
    bio: { type: String, default: '', maxlength: 500 },
  },
  studentAcademic: {
    grade: { type: Number, min: 9, max: 12 },
    board: { type: String, trim: true, maxlength: 80 },
    targetExams: [{ type: String, trim: true, maxlength: 80 }],
    examDate: { type: Date },
    subjectIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Syllabus' }],
  },
  parentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  studentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true, toJSON: { transform: sanitizeUserDocument }, toObject: { transform: sanitizeUserDocument } });

userSchema.index({ role: 1, accountStatus: 1, createdAt: -1 });

function sanitizeUserDocument(_doc, ret) {
  delete ret.passwordHash;
  delete ret.emailVerificationTokenHash;
  delete ret.emailVerificationExpiresAt;
  delete ret.passwordResetTokenHash;
  delete ret.passwordResetExpiresAt;
  delete ret.tokenVersion;
  delete ret.__v;
  return ret;
}

userSchema.methods.setPassword = async function setPassword(password) {
  this.passwordHash = await bcrypt.hash(password, 12);
};
userSchema.methods.comparePassword = function comparePassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};
userSchema.methods.toSafeObject = function toSafeObject() {
  return sanitizeUserDocument(this, this.toObject({ transform: false }));
};

const User = mongoose.models.User || mongoose.model('User', userSchema);
module.exports = { User };
