const { env } = require('../config/env');

let testTransport = null;

async function deliverEmail({ to, subject, html, text, templateId, templateParams = {} }) {
  if (testTransport) return testTransport({ to, subject, html, text });
  if (env.EMAIL_PROVIDER === 'console' && env.NODE_ENV !== 'production') {
    console.info(`[dev-email] ${subject} for ${to}\n${text}`);
    return;
  }
  if (env.EMAIL_PROVIDER === 'emailjs') {
    const required = [env.EMAILJS_SERVICE_ID, env.EMAILJS_PUBLIC_KEY, env.EMAILJS_PRIVATE_KEY, templateId];
    if (required.some((value) => !value)) throw new Error('EmailJS delivery is missing service, key, or template configuration.');
    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: env.EMAILJS_SERVICE_ID,
        template_id: templateId,
        user_id: env.EMAILJS_PUBLIC_KEY,
        accessToken: env.EMAILJS_PRIVATE_KEY,
        // EmailJS templates commonly name the recipient variable either
        // `to_email` or `email`; provide both so either configured template
        // resolves the account address instead of submitting an empty To field.
        template_params: { to_email: to, email: to, user_email: to, recipient_email: to, ...templateParams },
      }),
    });
    if (!response.ok) {
      const detail = await response.text();
      let message = '';
      try {
        const payload = JSON.parse(detail);
        message = typeof payload === 'string' ? payload : payload.message || payload.text || '';
      } catch {
        message = detail;
      }
      // Keep provider diagnostics useful without logging recipient addresses or OTPs.
      message = String(message)
        .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]')
        .replace(/\b\d{4,8}\b/g, '[code]')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 300);
      throw new Error(`EmailJS returned ${response.status}${message ? `: ${message}` : '.'}`);
    }
    return;
  }
  if (env.EMAIL_PROVIDER !== 'resend' || !env.RESEND_API_KEY || !env.EMAIL_FROM) {
    throw new Error('Email delivery is not configured.');
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject, html, text }),
  });
  if (!response.ok) throw new Error(`Email provider returned ${response.status}.`);
}

async function sendVerificationEmail(user, otp) {
  await deliverEmail({
    to: user.email,
    subject: 'Your MindTrace email verification code',
    html: `<p>Hello ${escapeHtml(user.name)},</p><p>Enter this code in MindTrace to verify your email address:</p><p style="font-size:28px;font-weight:bold;letter-spacing:8px">${escapeHtml(otp)}</p><p>This code expires in 10 minutes. If you did not create this account, you can ignore this email.</p>`,
    text: `Your MindTrace email verification code is ${otp}. It expires in 10 minutes.`,
    templateId: env.EMAILJS_VERIFICATION_TEMPLATE_ID,
    templateParams: { user_name: user.name, otp, expiry: '10 minutes' },
  });
}

async function sendPasswordResetEmail(user, otp) {
  await deliverEmail({
    to: user.email,
    subject: 'Your MindTrace password reset code',
    html: `<p>Hello ${escapeHtml(user.name)},</p><p>Enter this code in MindTrace to reset your password:</p><p style="font-size:28px;font-weight:bold;letter-spacing:8px">${escapeHtml(otp)}</p><p>This code expires in 10 minutes. If you did not request a password reset, you can ignore this email.</p>`,
    text: `Your MindTrace password reset code is ${otp}. It expires in 10 minutes. If you did not request a password reset, you can ignore this email.`,
    templateId: env.EMAILJS_PASSWORD_RESET_TEMPLATE_ID,
    templateParams: { user_name: user.name, otp, expiry: '10 minutes' },
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function setEmailTransportForTests(transport) { testTransport = transport; }

module.exports = { deliverEmail, sendVerificationEmail, sendPasswordResetEmail, setEmailTransportForTests };
