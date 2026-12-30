const { randomBytes } = require('node:crypto');
const { env } = require('../config/env');
const { safeEqual } = require('../utils/crypto');
const { AppError } = require('../utils/AppError');

const csrfCookieName = 'mt_csrf';

function setCsrfToken(_req, res) {
  const token = randomBytes(32).toString('base64url');
  res.cookie(csrfCookieName, token, {
    httpOnly: false,
    secure: env.NODE_ENV === 'production',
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
  if (!safeEqual(cookieToken, headerToken)) return next(new AppError(403, 'CSRF validation failed.', 'CSRF_INVALID'));
  return next();
}

module.exports = { csrfCookieName, setCsrfToken, csrfProtection };
