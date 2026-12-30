const { env } = require('./config/env');
const { connectDatabase } = require('./config/database');
const { createApp } = require('./app');
const dns = require("node:dns");
if (env.DNS_SERVERS.trim()) dns.setServers(env.DNS_SERVERS.split(',').map((server) => server.trim()).filter(Boolean));
async function start() {
  await connectDatabase();
  const app = createApp();
  console.info('[email-config]', {
    provider: env.EMAIL_PROVIDER,
    emailjsConfigured: Boolean(env.EMAILJS_SERVICE_ID && env.EMAILJS_PUBLIC_KEY && env.EMAILJS_PRIVATE_KEY && env.EMAILJS_VERIFICATION_TEMPLATE_ID && env.EMAILJS_PASSWORD_RESET_TEMPLATE_ID),
    resendConfigured: Boolean(env.RESEND_API_KEY && env.EMAIL_FROM),
  });
  const server = app.listen(env.PORT, () => console.info(`MindTrace API listening at ${env.BACKEND_URL}`));
  const shutdown = async (signal) => {
    console.info(`${signal} received; closing API.`);
    server.close(async () => {
      const mongoose = require('mongoose');
      await mongoose.disconnect();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((error) => {
  console.error('API startup failed:', error.message);
  process.exitCode = 1;
});
