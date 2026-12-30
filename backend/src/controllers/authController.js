const mongoose = require('mongoose');
const { env } = require('../config/env');
const { AppError } = require('../utils/AppError');
const authService = require('../services/authService');
const { User } = require('../models/User');
const { Session } = require('../models/Session');
const { expiresAtFromJwt } = require('../utils/tokens');

const accessCookie = 'mt_access';
const refreshCookie = 'mt_refresh';

function cookieOptions(httpOnly) {
  return {
    httpOnly,
    secure: env.NODE_ENV === 'production' || env.COOKIE_SAME_SITE === 'none',
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  };
}

function setAuthCookies(res, tokens) {
  res.cookie(accessCookie, tokens.accessToken, { ...cookieOptions(true), expires: expiresAtFromJwt(tokens.accessToken) });
  res.cookie(refreshCookie, tokens.refreshToken, { ...cookieOptions(true), expires: tokens.session?.expiresAt || expiresAtFromJwt(tokens.refreshToken) });
}

function clearAuthCookies(res) {
  res.clearCookie(accessCookie, cookieOptions(true));
  res.clearCookie(refreshCookie, cookieOptions(true));
}

function metadataFromRequest(req) {
  return { userAgent: req.get('user-agent') || '', ipAddress: req.ip || '' };
}

async function register(req, res, next) {
  try {
    const result = await authService.register(req.body, req.requestId);
    res.status(201).json({ data: result });
  } catch (error) { next(error); }
}

async function login(req, res, next) {
  try {
    // The shared sign-in page determines the destination from the authenticated
    // account role. Keep role assignment in the database; never accept it from
    // the request body.
    const result = await authService.login(req.body, metadataFromRequest(req), ['student', 'parent', 'teacher', 'platform_admin', 'school_admin']);
    setAuthCookies(res, result);
    res.json({ data: { user: result.user } });
  } catch (error) { next(error); }
}

async function loginForRole(req, res, next, role) {
  try {
    const result = await authService.login(req.body, metadataFromRequest(req), role);
    setAuthCookies(res, result);
    res.json({ data: { user: result.user } });
  } catch (error) { next(error); }
}

const adminLogin = (req, res, next) => loginForRole(req, res, next, ['platform_admin', 'school_admin']);
const parentLogin = (req, res, next) => loginForRole(req, res, next, 'parent');

async function refresh(req, res, next) {
  try {
    const result = await authService.rotateRefreshToken(req.cookies?.[refreshCookie], metadataFromRequest(req));
    setAuthCookies(res, result);
    res.json({ data: { user: result.user } });
  } catch (error) {
    clearAuthCookies(res);
    next(error);
  }
}

async function logout(req, res, next) {
  try {
    await authService.logout(req.cookies?.[refreshCookie], req.cookies?.[accessCookie]);
    clearAuthCookies(res);
    res.json({ data: { message: 'Signed out.' } });
  } catch (error) { next(error); }
}

async function logoutAll(req, res, next) {
  try {
    await authService.logoutAll(req.user._id);
    clearAuthCookies(res);
    res.json({ data: { message: 'Signed out on all devices.' } });
  } catch (error) { next(error); }
}

async function verifyEmail(req, res, next) {
  try { res.json({ data: await authService.verifyEmail(req.body.email, req.body.otp) }); }
  catch (error) { next(error); }
}

async function resendVerification(req, res, next) {
  try { res.json({ data: await authService.resendVerification(req.body.email, req.requestId) }); }
  catch (error) { next(error); }
}

async function forgotPassword(req, res, next) {
  try { res.json({ data: await authService.requestPasswordReset(req.body.email, req.requestId) }); }
  catch (error) { next(error); }
}

async function resetPassword(req, res, next) {
  try { res.json({ data: await authService.resetPassword(req.body.email, req.body.otp, req.body.password) }); }
  catch (error) { next(error); }
}

async function changePassword(req, res, next) {
  try {
    const result = await authService.changePassword(req.user._id, req.body.currentPassword, req.body.newPassword);
    clearAuthCookies(res);
    res.json({ data: result });
  } catch (error) { next(error); }
}

async function getCurrentUser(req, res) {
  res.json({ data: { user: authService.publicUser(req.user) } });
}

async function updateProfile(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    if (!user) throw new AppError(404, 'Account not found.', 'USER_NOT_FOUND');
    for (const key of ['name', 'profileImage']) if (req.body[key] !== undefined) user[key] = req.body[key];
    if (req.body.profile) user.profile = { ...user.profile.toObject(), ...req.body.profile };
    if (req.body.studentAcademic) user.studentAcademic = { ...user.studentAcademic.toObject(), ...req.body.studentAcademic };
    await user.save();
    res.json({ data: { user: authService.publicUser(user) } });
  } catch (error) { next(error); }
}

async function listSessions(req, res, next) {
  try {
    const sessions = await Session.find({ userId: req.user._id, revokedAt: null, expiresAt: { $gt: new Date() } }).sort({ lastUsedAt: -1 }).select('_id createdAt updatedAt lastUsedAt userAgent ipAddress expiresAt');
    res.json({ data: { sessions: sessions.map((session) => ({ id: session.id, createdAt: session.createdAt, lastUsedAt: session.lastUsedAt, userAgent: session.userAgent, ipAddress: session.ipAddress, expiresAt: session.expiresAt, current: session.id === req.sessionId })) } });
  } catch (error) { next(error); }
}

async function revokeSession(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.sessionId)) throw new AppError(404, 'Session not found.', 'SESSION_NOT_FOUND');
    const session = await Session.findOneAndUpdate({ _id: req.params.sessionId, userId: req.user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
    if (!session) throw new AppError(404, 'Session not found.', 'SESSION_NOT_FOUND');
    if (session.id === req.sessionId) clearAuthCookies(res);
    res.json({ data: { message: 'Session revoked.' } });
  } catch (error) { next(error); }
}

module.exports = { accessCookie, refreshCookie, cookieOptions, setAuthCookies, clearAuthCookies, register, login, adminLogin, parentLogin, refresh, logout, logoutAll, verifyEmail, resendVerification, forgotPassword, resetPassword, changePassword, getCurrentUser, updateProfile, listSessions, revokeSession };
