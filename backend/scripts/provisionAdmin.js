const mongoose = require('mongoose');
const dns = require('node:dns');
const { env } = require('../src/config/env');
const { User } = require('../src/models/User');
const { Session } = require('../src/models/Session');

async function main() {
  if (env.DNS_SERVERS.trim()) dns.setServers(env.DNS_SERVERS.split(',').map((server) => server.trim()).filter(Boolean));
  const email = process.env.ADMIN_ACCOUNT_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_ACCOUNT_PASSWORD;
  if (!email || !password) throw new Error('Set ADMIN_ACCOUNT_EMAIL and ADMIN_ACCOUNT_PASSWORD in backend/.env first.');
  if (password.length < 10 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    throw new Error('Admin password must be at least 10 characters and include lowercase, uppercase, and a number.');
  }

  await mongoose.connect(env.MONGODB_URI);
  let user = await User.findOne({ email }).select('+passwordHash +tokenVersion');
  if (!user) user = new User({ name: 'Santo', email, role: 'platform_admin' });
  user.name = user.name || 'Santo';
  user.role = 'platform_admin';
  user.accountStatus = 'active';
  user.emailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpiresAt = undefined;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.setPassword(password);
  await user.save();
  await Session.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  console.info(`Provisioned platform administrator ${email}.`);
}

main()
  .catch((error) => {
    console.error(`Admin provisioning failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => { if (mongoose.connection.readyState) await mongoose.disconnect(); });
