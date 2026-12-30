const { randomBytes } = require('node:crypto');
const { env } = require('../config/env');
const { safeEqual } = require('../utils/crypto');
const { AppError } = require('../utils/AppError');

const csrfCookieName = 'mt_csrf';

function setCsrfToken(_req, res) {
  const token = randomBytes(32).toString('base64url');
  res.cookie(csrfCookieName, token, {
    httpOnly: false,
    secure: env.NODE_ENV === 'production' || env.COOKIE_SAME_SITE === 'none',
    sameSite: env.COOKIE_SAME_SITE,
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
    path: '/',
  });
  res.json({ csrfToken: token });
}

function csrfProtection(req, _res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const cookieToken = req.cookies?.[csrfCookieName];
  const headerToken = req.get('x-csrf-token');
  if (!cookieToken || !headerToken) {
    console.warn('[csrf] rejected request: token component missing', {
      method: req.method,
      path: req.path,
      cookiePresent: Boolean(cookieToken),
      headerPresent: Boolean(headerToken),
    });
    return next(new AppError(403, 'CSRF validation failed.', 'CSRF_INVALID'));
  }
  if (!safeEqual(cookieToken, headerToken)) {
    console.warn('[csrf] rejected request: token mismatch', {
      method: req.method,
      path: req.path,
      cookiePresent: true,
      headerPresent: true,
    });
    return next(new AppError(403, 'CSRF validation failed.', 'CSRF_INVALID'));
  }
  return next();
}

module.exports = { csrfCookieName, setCsrfToken, csrfProtection };
