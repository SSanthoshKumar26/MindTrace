const jwt = require('jsonwebtoken');
const { randomUUID } = require('node:crypto');
const { env } = require('../config/env');

function signAccessToken(user, sessionId) {
  return jwt.sign({ sub: user.id, sid: sessionId, typ: 'access', ver: user.tokenVersion, jti: randomUUID() }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.ACCESS_TOKEN_EXPIRES_IN,
    issuer: 'mindtrace-api',
    audience: 'mindtrace-web',
  });
}

function signRefreshToken(user, sessionId) {
  return jwt.sign({ sub: user.id, sid: sessionId, typ: 'refresh', jti: randomUUID() }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.REFRESH_TOKEN_EXPIRES_IN,
    issuer: 'mindtrace-api',
    audience: 'mindtrace-web',
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, { issuer: 'mindtrace-api', audience: 'mindtrace-web' });
}

function verifyRefreshToken(token) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET, { issuer: 'mindtrace-api', audience: 'mindtrace-web' });
}

function expiresAtFromJwt(token, secret) {
  const decoded = jwt.decode(token);
  if (!decoded?.exp) throw new Error('Token expiration was not created.');
  return new Date(decoded.exp * 1000);
}

module.exports = { signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken, expiresAtFromJwt };
