const bcrypt = require('bcrypt');
const { randomInt } = require('node:crypto');
const { User } = require('../models/User');
const { Session } = require('../models/Session');
const { AppError } = require('../utils/AppError');
const { hashToken, safeEqual } = require('../utils/crypto');
const { signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken, expiresAtFromJwt } = require('../utils/tokens');
const { sendVerificationEmail, sendPasswordResetEmail } = require('./emailService');

const EMAIL_VERIFY_TTL_MS = 10 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 10 * 60 * 1000;
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('not-a-real-account-password', 12);

function createEmailOtp() {
  return String(randomInt(100000, 1000000));
}

function publicUser(user) {
  const value = user.toSafeObject ? user.toSafeObject() : user;
  return {
    id: String(value._id || value.id), name: value.name, email: value.email, role: value.role,
    accountStatus: value.accountStatus, emailVerified: value.emailVerified, profileImage: value.profileImage || '',
    profile: value.profile || {}, studentAcademic: value.studentAcademic || {},
    createdAt: value.createdAt, updatedAt: value.updatedAt,
  };
}

async function createEmailVerification(user, requestId) {
  const otp = createEmailOtp();
  user.emailVerificationTokenHash = hashToken(otp);
  user.emailVerificationExpiresAt = new Date(Date.now() + EMAIL_VERIFY_TTL_MS);
  await user.save();
  try { await sendVerificationEmail(user, otp, requestId); }
  catch (error) {
    throw new AppError(503, 'The account was created, but its verification email could not be sent. Check the email provider configuration or try resending the code.', 'EMAIL_DELIVERY_FAILED');
  }
}

async function register({ name, email, password, role = 'student' }, requestId) {
  const normalizedEmail = email.toLowerCase();
  if (await User.exists({ email: normalizedEmail })) throw new AppError(409, 'An account with this email already exists.', 'EMAIL_IN_USE');
  const user = new User({ name, email: normalizedEmail, role, accountStatus: 'active', emailVerified: false });
  await user.setPassword(password);
  await createEmailVerification(user, requestId);
  return { user: publicUser(user), message: 'If this address can be registered, verification instructions will be sent.' };
}

async function issueSession(user, metadata = {}) {
  const session = new Session({
    userId: user._id,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    userAgent: metadata.userAgent || '',
    ipAddress: metadata.ipAddress || '',
  });
  const accessToken = signAccessToken(user, session.id);
  const refreshToken = signRefreshToken(user, session.id);
  session.refreshTokenHash = hashToken(refreshToken);
  session.expiresAt = expiresAtFromJwt(refreshToken, undefined);
  await session.save();
  return { accessToken, refreshToken, session };
}

async function login({ email, password }, metadata, requiredRole = null) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash +tokenVersion');
  const matches = user ? await user.comparePassword(password) : await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
  if (!user || !matches) throw new AppError(401, 'Email or password is incorrect.', 'INVALID_CREDENTIALS');
  if (requiredRole && !(Array.isArray(requiredRole) ? requiredRole : [requiredRole]).includes(user.role)) throw new AppError(401, 'Email or password is incorrect.', 'INVALID_CREDENTIALS');
  if (user.accountStatus !== 'active') throw new AppError(403, 'This account is unavailable. Contact support.', 'ACCOUNT_UNAVAILABLE');
  if (!user.emailVerified && !['platform_admin', 'school_admin'].includes(user.role)) throw new AppError(403, 'Verify your email before signing in.', 'EMAIL_NOT_VERIFIED');
  const tokens = await issueSession(user, metadata);
  return { user: publicUser(user), ...tokens };
}

async function rotateRefreshToken(rawToken, metadata) {
  if (!rawToken) throw new AppError(401, 'Your session has expired. Please sign in again.', 'SESSION_EXPIRED');
  let payload;
  try { payload = verifyRefreshToken(rawToken); }
  catch { throw new AppError(401, 'Your session has expired. Please sign in again.', 'SESSION_EXPIRED'); }
  if (payload.typ !== 'refresh' || !payload.sub || !payload.sid) throw new AppError(401, 'Your session has expired. Please sign in again.', 'SESSION_EXPIRED');
  const session = await Session.findOne({ _id: payload.sid, userId: payload.sub }).select('+refreshTokenHash');
  if (!session || session.revokedAt || session.expiresAt <= new Date()) throw new AppError(401, 'Your session has expired. Please sign in again.', 'SESSION_EXPIRED');

  const oldHash = hashToken(rawToken);
  if (!safeEqual(oldHash, session.refreshTokenHash)) {
    await Session.updateMany({ userId: payload.sub, revokedAt: null }, { $set: { revokedAt: new Date() } });
    await User.updateOne({ _id: payload.sub }, { $inc: { tokenVersion: 1 } });
    throw new AppError(401, 'Session reuse was detected. Sign in again on your devices.', 'REFRESH_REUSE_DETECTED');
  }

  const user = await User.findById(payload.sub).select('+tokenVersion');
  if (!user || user.accountStatus !== 'active' || !user.emailVerified) {
    session.revokedAt = new Date();
    await session.save();
    throw new AppError(401, 'Your session is no longer available.', 'SESSION_EXPIRED');
  }
  const nextAccessToken = signAccessToken(user, session.id);
  const nextRefreshToken = signRefreshToken(user, session.id);
  const updated = await Session.findOneAndUpdate(
    { _id: session._id, userId: user._id, revokedAt: null, refreshTokenHash: oldHash, expiresAt: { $gt: new Date() } },
    { $set: { refreshTokenHash: hashToken(nextRefreshToken), expiresAt: expiresAtFromJwt(nextRefreshToken), lastUsedAt: new Date(), userAgent: metadata.userAgent || session.userAgent, ipAddress: metadata.ipAddress || session.ipAddress } },
    { returnDocument: 'after' },
  );
  if (!updated) {
    await Session.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
    await User.updateOne({ _id: user._id }, { $inc: { tokenVersion: 1 } });
    throw new AppError(401, 'Session reuse was detected. Sign in again on your devices.', 'REFRESH_REUSE_DETECTED');
  }
  return { user: publicUser(user), accessToken: nextAccessToken, refreshToken: nextRefreshToken, session: updated };
}

async function logout(rawToken, rawAccessToken) {
  if (!rawToken && !rawAccessToken) return;
  try {
    let payload;
    try { if (rawToken) payload = verifyRefreshToken(rawToken); } catch { /* Try the valid access cookie below. */ }
    if (!payload && rawAccessToken) payload = verifyAccessToken(rawAccessToken);
    if (payload && ['refresh', 'access'].includes(payload.typ) && payload.sub && payload.sid) {
      await Session.updateOne({ _id: payload.sid, userId: payload.sub, revokedAt: null }, { $set: { revokedAt: new Date() } });
    }
  } catch { /* Logout clears browser cookies even when the token is expired or malformed. */ }
}

async function logoutAll(userId) {
  await Session.updateMany({ userId, revokedAt: null }, { $set: { revokedAt: new Date() } });
  await User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } });
}

async function verifyEmail(email, otp) {
  const user = await User.findOne({ email: email.toLowerCase(), emailVerificationTokenHash: hashToken(otp), emailVerificationExpiresAt: { $gt: new Date() } }).select('+emailVerificationTokenHash +emailVerificationExpiresAt +tokenVersion');
  if (!user) throw new AppError(400, 'This verification code is invalid or has expired.', 'VERIFICATION_CODE_INVALID');
  user.emailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpiresAt = undefined;
  await user.save();
  // Return the persisted account role so the verification page can send each
  // account to its own sign-in flow even when the email link lost query state.
  return { user: publicUser(user), role: user.role, message: 'Email verified. You can now sign in.' };
}

async function resendVerification(email, requestId) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+emailVerificationTokenHash +emailVerificationExpiresAt');
  if (user && !user.emailVerified && user.accountStatus === 'active') await createEmailVerification(user, requestId);
  return { message: 'If the account needs verification, instructions will be sent to its email address.' };
}

async function requestPasswordReset(email, requestId) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordResetTokenHash +passwordResetExpiresAt');
  if (user && user.accountStatus === 'active') {
    const otp = createEmailOtp();
    user.passwordResetTokenHash = hashToken(otp);
    user.passwordResetExpiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS);
    await user.save();
    try { await sendPasswordResetEmail(user, otp, requestId); }
    catch { /* Keep the anti-enumeration response; provider failure was logged by emailService. */ }
  }
  return { message: 'If an account exists for that email, password reset instructions will be sent.' };
}

async function resetPassword(email, otp, password) {
  const user = await User.findOne({ email: email.toLowerCase(), passwordResetTokenHash: hashToken(otp), passwordResetExpiresAt: { $gt: new Date() } }).select('+passwordHash +passwordResetTokenHash +passwordResetExpiresAt +tokenVersion');
  if (!user) throw new AppError(400, 'This password reset code is invalid or has expired.', 'RESET_CODE_INVALID');
  await user.setPassword(password);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  user.tokenVersion += 1;
  await user.save();
  await Session.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  return { message: 'Password updated. Sign in again with your new password.' };
}

async function changePassword(userId, currentPassword, newPassword) {
  const user = await User.findById(userId).select('+passwordHash +tokenVersion');
  if (!user || !(await user.comparePassword(currentPassword))) throw new AppError(400, 'Current password is incorrect.', 'CURRENT_PASSWORD_INVALID');
  await user.setPassword(newPassword);
  user.tokenVersion += 1;
  await user.save();
  await Session.updateMany({ userId, revokedAt: null }, { $set: { revokedAt: new Date() } });
  return { message: 'Password changed. Sign in again on your devices.' };
}

module.exports = { publicUser, register, login, issueSession, rotateRefreshToken, logout, logoutAll, verifyEmail, resendVerification, requestPasswordReset, resetPassword, changePassword };
