const express = require('express');
const rateLimit = require('express-rate-limit');
const controller = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { registerSchema, loginSchema, emailOtpSchema, forgotPasswordSchema, resetPasswordSchema, changePasswordSchema } = require('../validators/authValidators');

const router = express.Router();
const limiter = (max, windowMs = 15 * 60 * 1000) => rateLimit({
  windowMs,
  limit: max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many attempts. Please try again later.' } },
  handler: (req, res, _next, options) => {
    console.warn('[auth-rate-limit]', { requestId: req.requestId, method: req.method, path: req.path });
    res.status(options.statusCode).json(options.message);
  },
});
const loginLimiter = limiter(8);
const registerLimiter = limiter(5, 60 * 60 * 1000);
const resetLimiter = limiter(5, 60 * 60 * 1000);
const verifyLimiter = limiter(8, 60 * 60 * 1000);

router.post('/register', registerLimiter, validateBody(registerSchema), controller.register);
router.post('/login', loginLimiter, validateBody(loginSchema), controller.login);
router.post('/admin/login', loginLimiter, validateBody(loginSchema), controller.adminLogin);
router.post('/parent/login', loginLimiter, validateBody(loginSchema), controller.parentLogin);
router.post('/refresh', limiter(30), controller.refresh);
router.post('/logout', limiter(30), controller.logout);
router.post('/logout-all', authenticate, limiter(10), controller.logoutAll);
router.post('/verify-email', verifyLimiter, validateBody(emailOtpSchema), controller.verifyEmail);
router.post('/resend-verification', verifyLimiter, validateBody(forgotPasswordSchema), controller.resendVerification);
router.post('/forgot-password', resetLimiter, validateBody(forgotPasswordSchema), controller.forgotPassword);
router.post('/reset-password', resetLimiter, validateBody(resetPasswordSchema), controller.resetPassword);
router.post('/change-password', authenticate, loginLimiter, validateBody(changePasswordSchema), controller.changePassword);
router.get('/sessions', authenticate, controller.listSessions);
router.delete('/sessions/:sessionId', authenticate, limiter(20), controller.revokeSession);

module.exports = router;
