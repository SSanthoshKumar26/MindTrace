const crypto = require('node:crypto');

function createOpaqueToken() {
  return crypto.randomBytes(32).toString('base64url');
}

function hashToken(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function safeEqual(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string') return false;
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && require('node:crypto').timingSafeEqual(a, b);
}

module.exports = { createOpaqueToken, hashToken, safeEqual };
