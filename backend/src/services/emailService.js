const { env } = require('../config/env');

let testTransport = null;

async function deliverEmail({ to, subject, html, text, templateId, templateParams = {}, requestId = 'unavailable' }) {
  const provider = testTransport ? 'test' : env.EMAIL_PROVIDER;
  const log = (status, details = {}) => console.info('[email-delivery]', {
    requestId, provider, status, ...details,
  });
  try {
    if (testTransport) {
      await testTransport({ to, subject, html, text });
      log('success', { providerResponse: 'accepted-by-test-transport' });
      return;
    }
    if (env.EMAIL_PROVIDER === 'console' && env.NODE_ENV !== 'production') {
      console.info(`[dev-email] ${subject} for ${to}\n${text}`);
      log('success', { providerResponse: 'written-to-development-console' });
      return;
    }
    if (env.EMAIL_PROVIDER === 'emailjs') {
      const required = [env.EMAILJS_SERVICE_ID, env.EMAILJS_PUBLIC_KEY, env.EMAILJS_PRIVATE_KEY, templateId];
      if (required.some((value) => !value)) throw Object.assign(new Error('EmailJS configuration is incomplete.'), { code: 'EMAILJS_CONFIG_MISSING' });
      const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: env.EMAILJS_SERVICE_ID,
          template_id: templateId,
          user_id: env.EMAILJS_PUBLIC_KEY,
          accessToken: env.EMAILJS_PRIVATE_KEY,
          template_params: { to_email: to, email: to, user_email: to, recipient_email: to, ...templateParams },
        }),
      });
      const providerResponse = (await response.text()).trim().slice(0, 80) || (response.ok ? 'accepted' : 'empty-response');
      if (!response.ok) throw Object.assign(new Error('EmailJS rejected the send request.'), { statusCode: response.status, code: `EMAILJS_HTTP_${response.status}` });
      log('success', { statusCode: response.status, providerResponse: /^[\w .-]+$/.test(providerResponse) ? providerResponse : 'accepted' });
      return;
    }
    if (env.EMAIL_PROVIDER !== 'resend' || !env.RESEND_API_KEY || !env.EMAIL_FROM) {
      throw Object.assign(new Error('Email delivery is not configured.'), { code: 'EMAIL_PROVIDER_CONFIG_MISSING' });
    }
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject, html, text }),
    });
    const providerBody = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error('Resend rejected the send request.'), { statusCode: response.status, code: `RESEND_HTTP_${response.status}` });
    log('success', { statusCode: response.status, providerResponse: providerBody.id ? 'accepted-with-id' : 'accepted' });
  } catch (error) {
    const errorCode = /^[A-Z0-9_.-]{1,64}$/i.test(String(error.code || ''))
      ? String(error.code)
      : (error.statusCode ? `${provider.toUpperCase()}_HTTP_${error.statusCode}` : 'PROVIDER_REQUEST_FAILED');
    log('failure', { statusCode: Number.isInteger(error.statusCode) ? error.statusCode : undefined, errorCode });
    throw new Error(`Email delivery failed (${errorCode}).`);
  }
}

async function sendVerificationEmail(user, otp, requestId) {
  await deliverEmail({
    to: user.email,
    subject: 'Your MindTrace email verification code',
    html: `<p>Hello ${escapeHtml(user.name)},</p><p>Enter this code in MindTrace to verify your email address:</p><p style="font-size:28px;font-weight:bold;letter-spacing:8px">${escapeHtml(otp)}</p><p>This code expires in 10 minutes. If you did not create this account, you can ignore this email.</p>`,
    text: `Your MindTrace email verification code is ${otp}. It expires in 10 minutes.`,
    templateId: env.EMAILJS_VERIFICATION_TEMPLATE_ID,
    templateParams: { user_name: user.name, otp, expiry: '10 minutes' },
    requestId,
  });
}

async function sendPasswordResetEmail(user, otp, requestId) {
  await deliverEmail({
    to: user.email,
    subject: 'Your MindTrace password reset code',
    html: `<p>Hello ${escapeHtml(user.name)},</p><p>Enter this code in MindTrace to reset your password:</p><p style="font-size:28px;font-weight:bold;letter-spacing:8px">${escapeHtml(otp)}</p><p>This code expires in 10 minutes. If you did not request a password reset, you can ignore this email.</p>`,
    text: `Your MindTrace password reset code is ${otp}. It expires in 10 minutes. If you did not request a password reset, you can ignore this email.`,
    templateId: env.EMAILJS_PASSWORD_RESET_TEMPLATE_ID,
    templateParams: { user_name: user.name, otp, expiry: '10 minutes' },
    requestId,
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function setEmailTransportForTests(transport) { testTransport = transport; }

module.exports = { deliverEmail, sendVerificationEmail, sendPasswordResetEmail, setEmailTransportForTests };
